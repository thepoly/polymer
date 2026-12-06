// Lanes for the margin word stream. Each lane carries one word up the screen.
// x is the distance from the text column (as a share of the margin); y is
// where the lane's word sits when the page loads, evenly spaced so words
// never bunch up.

export type StreamLane = {
  side: 'left' | 'right'
  x: number
  y: number
  size: number
  italic: boolean
  soft: boolean
}

const PER_SIDE = 12

// Fixed patterns so the layout is the same on server and client.
const X_STEPS = [8, 38, 4, 30, 14, 44, 6, 34, 20, 42, 10, 26]
const SIZES = [1.55, 1.0, 1.15, 1.75, 1.0, 1.25, 1.4, 1.05, 1.6, 1.1, 1.3, 1.0]

function side(name: 'left' | 'right', shift: number): StreamLane[] {
  return Array.from({ length: PER_SIDE }, (_, index) => {
    const pattern = (index + shift) % PER_SIDE
    return {
      side: name,
      x: X_STEPS[pattern],
      y: Math.round(((index + (name === 'left' ? 0.25 : 0.75)) / PER_SIDE) * 1000) / 10,
      size: SIZES[pattern],
      italic: pattern % 3 !== 1,
      soft: pattern % 2 === 1,
    }
  })
}

export const streamLanes: StreamLane[] = [...side('left', 0), ...side('right', 5)]
