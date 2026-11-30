import { describe, expect, it } from 'vitest'
import { curlAngle, curlEdgeX, curlRow, progressForEdge, type CurlShape } from '@/lib/pageCurlMath'

const paper: CurlShape = { k: 0.55, tilt: 0.12 }
const N = 40

function row(p: number, v = 0.5, shape = paper) {
  const xs = new Float32Array(N + 1)
  const zs = new Float32Array(N + 1)
  curlRow(p, v, shape, N, xs, zs)
  return { xs, zs }
}

describe('page curl', () => {
  it('lies flat on the right before the turn and on the left after it', () => {
    for (const v of [0, 0.5, 1]) {
      const before = row(0, v)
      const after = row(1, v)
      for (let i = 0; i <= N; i++) {
        expect(before.xs[i]).toBeCloseTo(i / N, 5)
        expect(before.zs[i]).toBeCloseTo(0, 5)
        expect(after.xs[i]).toBeCloseTo(-i / N, 5)
        expect(after.zs[i]).toBeCloseTo(0, 5)
      }
    }
  })

  it('never goes through the paper and keeps its length', () => {
    for (let p = 0; p <= 1; p += 0.05) {
      for (const v of [0, 0.3, 1]) {
        const { xs, zs } = row(p, v)
        let length = 0
        for (let i = 0; i < N; i++) {
          expect(zs[i + 1]).toBeGreaterThanOrEqual(-1e-6)
          length += Math.hypot(xs[i + 1] - xs[i], zs[i + 1] - zs[i])
        }
        expect(length).toBeCloseTo(1, 4)
      }
    }
  })

  it('lifts the free edge before the spine', () => {
    const p = 0.2
    expect(curlAngle(p, 1, 0.5, paper)).toBeGreaterThan(curlAngle(p, 0, 0.5, paper))
    expect(curlAngle(p, 0, 0.5, paper)).toBe(0)
  })

  it('turns the bottom corner first when tilted that way', () => {
    expect(curlAngle(0.3, 1, 1, paper)).toBeGreaterThan(curlAngle(0.3, 1, 0, paper))
  })

  it('moves the edge steadily from right to left', () => {
    let last = curlEdgeX(0, paper)
    expect(last).toBeCloseTo(1, 5)
    for (let p = 0.05; p <= 1.0001; p += 0.05) {
      const x = curlEdgeX(Math.min(p, 1), paper)
      expect(x).toBeLessThan(last)
      last = x
    }
    expect(last).toBeCloseTo(-1, 5)
  })

  it('finds the progress that puts the edge under the pointer', () => {
    for (const x of [0.9, 0.4, 0, -0.5, -0.95]) {
      expect(curlEdgeX(progressForEdge(x, paper), paper)).toBeCloseTo(x, 3)
    }
    expect(progressForEdge(1.2, paper)).toBe(0)
    expect(progressForEdge(-1.2, paper)).toBe(1)
  })
})
