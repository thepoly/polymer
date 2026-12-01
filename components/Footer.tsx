import { getCurrentEdition } from '@/lib/getCurrentEdition'
import { getTheme } from '@/lib/getTheme'
import FooterClient from './FooterClient'

/** `flush`: no space above the footer's rule (content runs right down to it) */
export default async function Footer({ flush = false }: { flush?: boolean } = {}) {
  const [edition, theme] = await Promise.all([getCurrentEdition(), getTheme()])
  return (
    <FooterClient
      volume={edition.volume}
      edition={edition.issue}
      flush={flush}
      // Half again the header rule's weight (Theme → header animation → line
      // weight): the header's 1px rule usually straddles two device pixels on
      // scaled screens, so the footer's, drawn as a box, read thinner at the
      // same weight (2026-12-01)
      lineWeight={theme.headerAnimation.lineWeight * 1.5}
    />
  )
}
