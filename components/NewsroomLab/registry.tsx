import React from 'react'
import { BrandStory } from './brand/Story'
import { BrandToday } from './brand/Today'
import type { DirectionSlug } from './Chrome'
import { DeskStory } from './desk/Story'
import { DeskToday } from './desk/Today'
import { NewsprintStory } from './newsprint/Story'
import { NewsprintToday } from './newsprint/Today'
import { QuietStory } from './quiet/Story'
import { QuietToday } from './quiet/Today'

export const SCREENS: Record<DirectionSlug, { today: () => React.ReactElement; story: () => React.ReactElement }> = {
  newsprint: { today: NewsprintToday, story: NewsprintStory },
  quiet: { today: QuietToday, story: QuietStory },
  desk: { today: DeskToday, story: DeskStory },
  brand: { today: BrandToday, story: BrandStory },
}
