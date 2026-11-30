import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  FrontSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from "three";
import { curlAngle, curlRow, type CurlShape } from "@/lib/pageCurlMath";

/**
 * Draws one turning page of the print edition in WebGL, over the page
 * images in the page itself. Loaded only when the viewer comes into view.
 *
 * At rest there is nothing on the canvas: the pages are plain images. When
 * a page turns, the viewer shows the pages that lie beneath it and this
 * draws the sheet on top: bent along `lib/pageCurlMath`, shaded where it
 * faces away from the light, with soft shadows on the pages around it.
 * World units are CSS pixels; the spine is at x = 0 and the page's vertical
 * middle at y = 0.
 *
 * Sharpness: a flat sheet must look exactly like the image beneath it. So
 * each page image is scaled once, by the browser's own high-quality filter,
 * to the page's size in device pixels, and the canvas is sized in whole
 * device pixels. A flat sheet then maps one texel to one screen pixel.
 * (Handing the GPU the 700px image instead made it blend that with a
 * half-size mipmap, which blurred the text the moment a page lifted.)
 */

export type CurlMode = "spread" | "single";

/** Segments across and down the page */
const COLS = 48;
const ROWS = 12;
/** Camera distance in page heights: far enough that a lifted page grows by about a fifth at most */
const CAMERA_DISTANCE = 3;
/** Room around the book for a lifted page, as fractions of the page */
const PAD_X = 0.06;
const PAD_Y = 0.15;
/** Light from the right, in front; shade never goes below AMBIENT */
const LIGHT = { x: 0.35, z: 1 };
const AMBIENT = 0.5;
/** Brightness of a face whose normal meets the light at `dot`: flat paper is exactly 1, the image as is */
const lit = (dot: number) => AMBIENT + (1 - AMBIENT) * Math.min(1, Math.max(0, dot) / LIGHT.z);
/** The back of a page when the viewer shows one page at a time */
const PAPER = 0xf4f2ed;

const shadowVertex = /* glsl */ `
attribute float aEdge;
attribute float aAlpha;
varying float vEdge;
varying float vAlpha;
void main() {
  vEdge = aEdge;
  vAlpha = aAlpha;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const shadowFragment = /* glsl */ `
varying float vEdge;
varying float vAlpha;
void main() {
  float f = 1.0 - vEdge;
  gl_FragColor = vec4(0.0, 0.0, 0.0, vAlpha * f * f);
}`;

/** A strip on the paper, one quad per row: inner edge against the sheet, outer edge faded out */
function shadowStrip() {
  const geometry = new BufferGeometry();
  const verts = (ROWS + 1) * 2;
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(verts * 3), 3));
  const edge = new Float32Array(verts);
  for (let j = 0; j <= ROWS; j++) edge[j * 2 + 1] = 1;
  geometry.setAttribute("aEdge", new BufferAttribute(edge, 1));
  geometry.setAttribute("aAlpha", new BufferAttribute(new Float32Array(verts), 1));
  const index: number[] = [];
  for (let j = 0; j < ROWS; j++) {
    const a = j * 2;
    index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  geometry.setIndex(index);
  const material = new ShaderMaterial({
    vertexShader: shadowVertex,
    fragmentShader: shadowFragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide, // the left strip's winding is mirrored
  });
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = 0;
  mesh.frustumCulled = false;
  return mesh;
}

export class PageCurl {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(30, 1, 1, 10000);
  /** Page images by URL: loading, and loaded */
  private images = new Map<string, Promise<void>>();
  private sources = new Map<string, HTMLImageElement>();
  /** Textures by URL and size in device pixels (`fit` drops other sizes) */
  private textures = new Map<string, CanvasTexture>();
  private bufSize = new Vector2();
  private position: BufferAttribute;
  private frontColor: BufferAttribute;
  private backColor: BufferAttribute;
  private front: Mesh<BufferGeometry, MeshBasicMaterial>;
  private back: Mesh<BufferGeometry, MeshBasicMaterial>;
  private shadowRight = shadowStrip();
  private shadowLeft = shadowStrip();
  private xs = new Float32Array(COLS + 1);
  private zs = new Float32Array(COLS + 1);
  /** Right and left page widths and the page height, in device pixels (they can differ by one) */
  private WR = 1;
  private WL = 1;
  private H = 1;
  private mode: CurlMode = "spread";

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = SRGBColorSpace;
    // `fit` sizes the drawing buffer in device pixels itself
    this.renderer.setPixelRatio(1);

    const verts = (COLS + 1) * (ROWS + 1);
    this.position = new BufferAttribute(new Float32Array(verts * 3), 3);
    this.frontColor = new BufferAttribute(new Float32Array(verts * 3), 3);
    this.backColor = new BufferAttribute(new Float32Array(verts * 3), 3);
    const frontUv = new Float32Array(verts * 2);
    const backUv = new Float32Array(verts * 2);
    const index: number[] = [];
    for (let j = 0; j <= ROWS; j++) {
      for (let i = 0; i <= COLS; i++) {
        const n = j * (COLS + 1) + i;
        frontUv[n * 2] = i / COLS;
        backUv[n * 2] = 1 - i / COLS;
        frontUv[n * 2 + 1] = backUv[n * 2 + 1] = 1 - j / ROWS;
        if (i < COLS && j < ROWS) {
          const a = n;
          const b = n + 1;
          const c = n + COLS + 1;
          const d = c + 1;
          index.push(a, c, b, b, c, d);
        }
      }
    }
    const sheet = (uv: Float32Array, color: BufferAttribute, side: typeof FrontSide | typeof BackSide) => {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", this.position);
      geometry.setAttribute("uv", new BufferAttribute(uv, 2));
      geometry.setAttribute("color", color);
      geometry.setIndex(index);
      const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, side }));
      mesh.renderOrder = 1;
      mesh.frustumCulled = false;
      return mesh;
    };
    this.front = sheet(frontUv, this.frontColor, FrontSide);
    this.back = sheet(backUv, this.backColor, BackSide);
    this.scene.add(this.shadowRight, this.shadowLeft, this.front, this.back);
  }

  /**
   * Places the canvas over the book `el`, whose padding box holds the
   * pages: two facing pages with the spine in the middle, or one page
   * turning about its left edge.
   *
   * Everything is in device pixels, rounded the way the browser rounds the
   * page images it draws (each edge to the nearest device pixel), so a flat
   * sheet covers its image exactly, one texel per pixel. Without this the
   * book's fractional position (x = 631.5 device px at 150%, say) put the
   * sheet half a pixel off the image: it jumped when picked up, and every
   * texel was smeared across two pixels.
   *
   * Call it before each turn too: text loading above the viewer can move
   * the book by a fraction of a pixel without resizing it.
   */
  fit(el: HTMLElement, mode: CurlMode) {
    const dpr = window.devicePixelRatio || 1;
    const rect = el.getBoundingClientRect();
    const ox = (rect.left + el.clientLeft) * dpr;
    const oy = (rect.top + el.clientTop) * dpr;
    const pages = mode === "spread" ? 2 : 1;
    const pageW = (el.clientWidth / pages) * dpr;
    const img = el.querySelector("img");
    const pageH = (img ? img.getBoundingClientRect().height : el.clientHeight) * dpr;

    // Page edges where the browser draws them: rounded to whole CSS pixels
    // in the document, then scaled to device pixels and rounded again
    const snap = (device: number, scroll: number) => Math.round((Math.round(device / dpr + scroll) - scroll) * dpr);
    const sx = (v: number) => snap(v, window.scrollX);
    const sy = (v: number) => snap(v, window.scrollY);
    const x0 = sx(ox);
    const spine = mode === "spread" ? sx(ox + pageW) : x0;
    const x1 = sx(ox + pageW * pages);
    const y0 = sy(oy);
    const y1 = sy(oy + pageH);
    this.mode = mode;
    this.WR = Math.max(1, x1 - spine);
    this.WL = mode === "spread" ? Math.max(1, spine - x0) : this.WR;
    this.H = Math.max(1, y1 - y0);

    // The canvas, in whole device pixels; a single page turns out of sight
    // past its left edge, so its canvas starts there
    const padX = Math.round(this.WR * PAD_X);
    const padY = Math.round(this.H * PAD_Y);
    const cx0 = mode === "spread" ? x0 - padX : spine;
    const cx1 = x1 + padX;
    const cy0 = y0 - padY;
    const cy1 = y1 + padY;
    const bufW = cx1 - cx0;
    const bufH = cy1 - cy0;

    // World units are device pixels: x from the spine, y up from the page's middle
    const camX = (cx0 + cx1) / 2 - spine;
    const camY = (y0 + y1) / 2 - (cy0 + cy1) / 2;
    const d = this.H * CAMERA_DISTANCE;
    this.camera.aspect = bufW / bufH;
    this.camera.fov = (2 * Math.atan(bufH / 2 / d) * 180) / Math.PI;
    this.camera.near = d * 0.05;
    this.camera.far = d * 2;
    this.camera.position.set(camX, camY, d);
    this.camera.lookAt(camX, camY, 0);
    this.camera.updateProjectionMatrix();
    const size = this.renderer.getSize(this.bufSize);
    if (size.x !== bufW || size.y !== bufH) this.renderer.setSize(bufW, bufH, false);
    Object.assign(this.canvas.style, {
      left: `${(cx0 - ox) / dpr}px`,
      top: `${(cy0 - oy) / dpr}px`,
      width: `${bufW / dpr}px`,
      height: `${bufH / dpr}px`,
    });

    // Drop textures made for another size
    const sizes = new Set([`${this.WR}x${this.H}`, `${this.WL}x${this.H}`]);
    for (const [key, t] of this.textures) {
      if (!sizes.has(key.slice(key.lastIndexOf(" ") + 1))) {
        t.dispose();
        this.textures.delete(key);
      }
    }
  }

  /** Starts loading a page image; resolves when it can be drawn */
  load(url: string): Promise<void> {
    let promise = this.images.get(url);
    if (!promise) {
      promise = new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
      }).then((img) => {
        this.sources.set(url, img);
      });
      promise.catch(() => this.images.delete(url));
      this.images.set(url, promise);
    }
    return promise;
  }

  /** True when the page image is loaded and a turn can start straight away */
  has(url: string) {
    return this.sources.has(url);
  }

  /** The page image as a texture `w` × `h` device pixels: the size it lies flat at */
  private texture(url: string, w: number, h: number): CanvasTexture | null {
    const key = `${url} ${w}x${h}`;
    const cached = this.textures.get(key);
    if (cached) return cached;
    const img = this.sources.get(url);
    if (!img) return null;
    const scaled = document.createElement("canvas");
    scaled.width = w;
    scaled.height = h;
    const ctx = scaled.getContext("2d");
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, scaled.width, scaled.height);
    const texture = new CanvasTexture(scaled);
    texture.colorSpace = SRGBColorSpace;
    // Flat, one texel per pixel (mip level 0); mipmaps only for the foreshortened curl
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.renderer.initTexture(texture);
    this.textures.set(key, texture);
    return texture;
  }

  /**
   * The faces of the page about to turn: `back` null is plain paper. The
   * front lies flat on the right page, the back on the left one.
   */
  setSheet(front: string, back: string | null) {
    const f = this.texture(front, this.WR, this.H);
    const b = back ? this.texture(back, this.WL, this.H) : null;
    this.front.material.map = f;
    this.front.material.needsUpdate = true;
    this.back.material.map = b;
    this.back.material.color.set(b ? 0xffffff : PAPER);
    this.back.material.needsUpdate = true;
  }

  /** Draws the sheet at progress `p` (0 flat on the right, 1 turned over) */
  render(p: number, shape: CurlShape) {
    const { WR, WL, H, xs, zs } = this;
    // Page widths to device pixels: the left page may be a pixel narrower or wider
    const X = (x: number) => x * (x < 0 ? WL : WR);
    const pos = this.position.array as Float32Array;
    const fc = this.frontColor.array as Float32Array;
    const bc = this.backColor.array as Float32Array;
    const right = this.shadowRight.geometry;
    const left = this.shadowLeft.geometry;
    const rPos = right.getAttribute("position").array as Float32Array;
    const rAlpha = right.getAttribute("aAlpha").array as Float32Array;
    const lPos = left.getAttribute("position").array as Float32Array;
    const lAlpha = left.getAttribute("aAlpha").array as Float32Array;
    // The paper the shadows may fall on, in page widths
    const paperLeft = this.mode === "spread" ? -1 : 0;

    for (let j = 0; j <= ROWS; j++) {
      const v = j / ROWS;
      const y = H / 2 - v * H;
      curlRow(p, v, shape, COLS, xs, zs);
      let maxI = 0;
      let minI = 0;
      for (let i = 0; i <= COLS; i++) {
        const n = (j * (COLS + 1) + i) * 3;
        pos[n] = X(xs[i]);
        pos[n + 1] = y;
        pos[n + 2] = zs[i] * WR;
        if (xs[i] > xs[maxI]) maxI = i;
        if (xs[i] < xs[minI]) minI = i;
        // Shade by how squarely each face meets the light; flat is exactly the image
        const phi = curlAngle(p, i / COLS, v, shape);
        const s = Math.sin(phi);
        const c = Math.cos(phi);
        const f = lit(-s * LIGHT.x + c * LIGHT.z);
        const b = lit(s * LIGHT.x - c * LIGHT.z);
        fc[n] = fc[n + 1] = fc[n + 2] = f;
        bc[n] = bc[n + 1] = bc[n + 2] = b;
      }

      // Shadow on the paper beside the sheet, deeper and wider the higher the sheet is there
      const strip = (out: Float32Array, alpha: Float32Array, i: number, dir: 1 | -1) => {
        const lift = zs[i];
        const width = 0.04 + 0.4 * lift;
        let inner = xs[i];
        let outer = inner + dir * width;
        const lo = paperLeft;
        const hi = 1;
        inner = Math.min(hi, Math.max(lo, inner));
        outer = Math.min(hi, Math.max(lo, outer));
        const k = j * 2;
        out[k * 3] = X(inner);
        out[k * 3 + 1] = y;
        out[k * 3 + 3] = X(outer);
        out[k * 3 + 4] = y;
        const a = inner === outer ? 0 : Math.min(0.42, lift * 1.4);
        alpha[k] = alpha[k + 1] = a;
      };
      strip(rPos, rAlpha, maxI, 1);
      strip(lPos, lAlpha, minI, -1);
      if (this.mode === "single") lAlpha[j * 2] = lAlpha[j * 2 + 1] = 0;
    }

    this.position.needsUpdate = true;
    this.frontColor.needsUpdate = true;
    this.backColor.needsUpdate = true;
    for (const g of [right, left]) {
      g.getAttribute("position").needsUpdate = true;
      g.getAttribute("aAlpha").needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera);
  }

  /** Empties the canvas once the turn is over */
  clear() {
    this.renderer.clear();
  }

  dispose() {
    for (const t of this.textures.values()) t.dispose();
    this.textures.clear();
    this.sources.clear();
    for (const m of [this.front, this.back, this.shadowRight, this.shadowLeft]) {
      m.geometry.dispose();
      (m.material as MeshBasicMaterial | ShaderMaterial).dispose();
    }
    this.renderer.dispose();
    // Free the GPU context only once the canvas has left the page. A canvas
    // that stays (Fast Refresh, an effect re-run) hands its context to the
    // next PageCurl, and a context lost on purpose never comes back: three
    // would fail with "Cannot read properties of null (reading 'precision')".
    if (!this.canvas.isConnected) this.renderer.forceContextLoss();
  }
}
