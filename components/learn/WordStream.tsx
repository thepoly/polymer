'use client'

import { useState } from 'react'
import Link from 'next/link'
import { streamLanes as lanes } from './streamLanes'

export type StreamWord = { id: string; term: string }

export default function WordStream({ initial, pool }: { initial: StreamWord[]; pool: StreamWord[] }) {
  const [words, setWords] = useState(initial)

  // Each time a lane's word leaves the top, send a new one up from the bottom.
  const refill = (lane: number) => {
    setWords((current) => {
      const showing = new Set(current.map((word) => word.id))
      const unseen = pool.filter((word) => !showing.has(word.id))
      const fresh = unseen.length > 0 ? unseen : pool
      if (fresh.length === 0) return current
      const next = [...current]
      next[lane] = fresh[Math.floor(Math.random() * fresh.length)]
      return next
    })
  }

  return (
    <nav className="learn-cloud" aria-label="Style guide entries">
      {(['left', 'right'] as const).map((side) => (
        <div key={side} className={`learn-cloud-side learn-cloud-${side}`}>
          {lanes.map((lane, index) =>
            lane.side === side && words[index] ? (
              <Link
                key={index}
                href={`/learn/style-guide#${words[index].id}`}
                className={`${lane.italic ? 'is-italic' : ''}${lane.soft ? ' is-soft' : ''}`}
                style={
                  {
                    '--x': `${lane.x}%`,
                    '--y': `${lane.y}%`,
                    '--size': `${lane.size}rem`,
                    '--phase': 1 - lane.y / 100,
                  } as React.CSSProperties
                }
                onAnimationIteration={() => refill(index)}
              >
                {words[index].term}
              </Link>
            ) : null,
          )}
        </div>
      ))}
    </nav>
  )
}
