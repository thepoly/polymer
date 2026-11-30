/**
 * The shape of a page as it turns, in page widths (the spine at x = 0, the
 * page lying flat to the right of it when not yet turned, z towards the
 * reader). Used by the print edition viewer's page turn.
 *
 * Each row of the page is a curve of fixed length 1 whose angle to the
 * paper rises from 0 (flat on the right) to π (flat on the left). The free
 * edge leads: it lifts first and lands first, so the page peels up from the
 * edge, rolls over and lays down from the edge in, as a page turned by its
 * corner does.
 */

export type CurlShape = {
  /** How far the edge leads the spine (0 is a stiff board; 0.5–0.7 is paper) */
  k: number
  /** How far the bottom rows lead the top ones (negative: the top leads). 0 turns square */
  tilt: number
}

const smoothstep = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

/** The page's angle to the paper at `u` across the page (0 spine, 1 edge) and `v` down it (0 top), at progress `p` */
export function curlAngle(p: number, u: number, v: number, shape: CurlShape): number {
  const a = p * (1 + shape.k) - shape.k * (1 - u) + shape.tilt * (v - 0.5) * Math.sin(Math.PI * p)
  return Math.PI * smoothstep(a)
}

/**
 * One row of the page as `n` segments: fills `xs` and `zs` (length n + 1)
 * with the points from the spine (index 0) to the edge (index n).
 */
export function curlRow(p: number, v: number, shape: CurlShape, n: number, xs: Float32Array | number[], zs: Float32Array | number[]) {
  xs[0] = 0
  zs[0] = 0
  for (let i = 0; i < n; i++) {
    const phi = curlAngle(p, (i + 0.5) / n, v, shape)
    xs[i + 1] = xs[i] + Math.cos(phi) / n
    zs[i + 1] = zs[i] + Math.sin(phi) / n
  }
}

/** Where the middle of the free edge is across the book at progress `p`: 1 unturned, −1 turned */
export function curlEdgeX(p: number, shape: CurlShape, n = 48): number {
  let x = 0
  for (let i = 0; i < n; i++) x += Math.cos(curlAngle(p, (i + 0.5) / n, 0.5, shape)) / n
  return x
}

/** The progress at which the free edge is at `x` (−1 to 1), so a dragged page follows the pointer */
export function progressForEdge(x: number, shape: CurlShape): number {
  if (x >= 1) return 0
  if (x <= -1) return 1
  let lo = 0
  let hi = 1
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2
    if (curlEdgeX(mid, shape) > x) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}
