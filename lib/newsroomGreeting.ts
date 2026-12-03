/**
 * The newsroom landing page's greeting: an inspirational saying, one picked
 * at random on each load, in many languages including English (Anthony,
 * 2026-12-02). The heading is the saying and the person's first name.
 * Clicking a non-English saying swaps it for its English meaning (and back);
 * hovering shows the language and a pronunciation for non-Latin scripts.
 *
 * Only well-known proverbs and sayings whose wording and meaning are settled;
 * check a new one with a native speaker before adding it. `lang` is the BCP 47
 * tag, so browsers pick the right fonts and read right-to-left text correctly.
 */
export type NewsroomSaying = {
  text: string
  lang: string
  language: string
  /** Pronunciation, for scripts other than Latin. */
  romanized?: string
  /** What it means in English, no closing period: it stands in the heading (absent for English sayings). */
  meaning?: string
}

export const NEWSROOM_SAYINGS: readonly NewsroomSaying[] = [
  { text: 'Make today count', lang: 'en', language: 'English' },
  { text: 'Fortune favors the bold', lang: 'en', language: 'English' },
  { text: 'The best is yet to come', lang: 'en', language: 'English' },
  { text: 'Carpe diem', lang: 'la', language: 'Latin', meaning: 'Seize the day' },
  { text: 'Audentes fortuna iuvat', lang: 'la', language: 'Latin', meaning: 'Fortune favors the bold' },
  { text: '七転び八起き', lang: 'ja', language: 'Japanese', romanized: 'nana korobi ya oki', meaning: 'Fall down seven times, get up eight' },
  {
    text: '千里之行，始于足下',
    lang: 'zh',
    language: 'Chinese',
    romanized: 'qiān lǐ zhī xíng, shǐ yú zú xià',
    meaning: 'A journey of a thousand miles begins with a single step',
  },
  { text: '시작이 반이다', lang: 'ko', language: 'Korean', romanized: 'sijagi banida', meaning: 'Starting is half the work' },
  { text: 'जहाँ चाह, वहाँ राह', lang: 'hi', language: 'Hindi', romanized: 'jahān chāh, vahān rāh', meaning: 'Where there’s a will, there’s a way' },
  { text: 'من جدّ وجد', lang: 'ar', language: 'Arabic', romanized: 'man jadda wajad', meaning: 'Whoever strives, succeeds' },
  {
    text: 'Терпение и труд всё перетрут',
    lang: 'ru',
    language: 'Russian',
    romanized: 'terpeniye i trud vsyo peretrut',
    meaning: 'Patience and work grind through everything',
  },
  { text: 'Αρχή ήμισυ παντός', lang: 'el', language: 'Greek', romanized: 'archí ímisi pantós', meaning: 'The beginning is half of everything' },
  { text: 'Querer es poder', lang: 'es', language: 'Spanish', meaning: 'Where there’s a will, there’s a way' },
  { text: 'Petit à petit, l’oiseau fait son nid', lang: 'fr', language: 'French', meaning: 'Little by little, the bird builds its nest' },
  { text: 'Chi va piano va sano e va lontano', lang: 'it', language: 'Italian', meaning: 'Slow and steady goes safely and far' },
  { text: 'Übung macht den Meister', lang: 'de', language: 'German', meaning: 'Practice makes the master' },
  { text: 'Oefening baart kunst', lang: 'nl', language: 'Dutch', meaning: 'Practice makes perfect' },
  { text: 'Quem não arrisca não petisca', lang: 'pt', language: 'Portuguese', meaning: 'Nothing ventured, nothing gained' },
  { text: 'Kto pyta, nie błądzi', lang: 'pl', language: 'Polish', meaning: 'Whoever asks doesn’t lose their way' },
  { text: 'Damlaya damlaya göl olur', lang: 'tr', language: 'Turkish', meaning: 'Drop by drop, a lake forms' },
  { text: 'Haba na haba hujaza kibaba', lang: 'sw', language: 'Swahili', meaning: 'Little by little fills the measure' },
  { text: 'Ní neart go cur le chéile', lang: 'ga', language: 'Irish', meaning: 'There is no strength without unity' },
  { text: 'Có công mài sắt, có ngày nên kim', lang: 'vi', language: 'Vietnamese', meaning: 'Keep grinding iron and one day it becomes a needle' },
  { text: 'Kapag may tiyaga, may nilaga', lang: 'tl', language: 'Tagalog', meaning: 'Where there’s perseverance, there’s a reward' },
]

export type NewsroomGreeting = { saying: NewsroomSaying; name: string | null }

export function newsroomGreeting(name: string | null | undefined, random: () => number = Math.random): NewsroomGreeting {
  const saying = NEWSROOM_SAYINGS[Math.floor(random() * NEWSROOM_SAYINGS.length)] ?? NEWSROOM_SAYINGS[0]
  return { saying, name: name?.trim() || null }
}

/** The hover text: "Japanese · nana korobi ya oki · Click for English". */
export function sayingHint(saying: NewsroomSaying): string | null {
  if (!saying.meaning) return null
  return [saying.language, saying.romanized, 'Click for English'].filter(Boolean).join(' · ')
}
