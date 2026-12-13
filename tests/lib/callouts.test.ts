import { describe, expect, it } from 'vitest'
import { calloutHref, calloutsOf, withCallouts } from '../../lib/callouts'

describe('callouts', () => {
  it('keeps only ones there are', () => {
    expect(calloutsOf({ callouts: [{ kind: 'tip', at: 'lead' }, { kind: 'toString', at: 'lead' }, { kind: 'tip' }, null] })).toEqual([{ kind: 'tip', at: 'lead' }])
    expect(calloutsOf(null)).toEqual([])
  })
  it('stand by the story in their place, and say where only while arranging', () => {
    const story = withCallouts({ id: 1 } as never, 'left-0', [{ kind: 'event', at: 'left-0', below: true }]) as { callouts?: unknown }
    expect(story.callouts).toEqual({ above: undefined, below: 'event', place: null })
    expect(calloutHref('tip')).toBe('/submit?type=tip')
  })
})
