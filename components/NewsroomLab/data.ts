// Sample content shared by all four lab directions, so they can be compared
// on identical material. Static on purpose: the lab is about the look, not
// how anything works. Story statuses beyond draft/published don't exist in
// the CMS yet; they're here to show what a budget could look like.

export type Status = 'pitched' | 'drafting' | 'editing' | 'copy' | 'ready' | 'published'
export type Section = 'News' | 'Features' | 'Opinion' | 'Sports'
export type PhotoState = 'none' | 'assigned' | 'in' | 'set'

export const STATUS_ORDER: Status[] = ['pitched', 'drafting', 'editing', 'copy', 'ready', 'published']

export const STATUS_LABEL: Record<Status, string> = {
  pitched: 'Pitched',
  drafting: 'Drafting',
  editing: 'In edit',
  copy: 'Copy desk',
  ready: 'Ready',
  published: 'Published',
}

export const PHOTO_LABEL: Record<PhotoState, string> = {
  none: 'No photo',
  assigned: 'Photo assigned',
  in: 'Photos in',
  set: 'Photo set',
}

export const SECTIONS: Section[] = ['News', 'Features', 'Opinion', 'Sports']

export const me = {
  name: 'Anthony Santiago',
  first: 'Anthony',
  initials: 'AS',
  role: 'Editor in Chief',
}

export const edition = {
  volume: 'CXLIV',
  issue: 8,
  date: 'Wednesday, December 2, 2026',
  shortDate: 'Wed, Dec 2',
  printDeadline: '11:00 p.m.',
  toPress: '4h 12m',
  toPressClock: '04:12:33',
}

export const img = (name: string, size: '640x426' | '1200x798' = '640x426') =>
  `/api/media/file/${name}-${size}.webp`

export type BudgetStory = {
  id: number
  section: Section
  kicker: string
  title: string
  writer: string
  editor: string
  status: Status
  words: number
  target: number
  photo: PhotoState
  updated: string
  image?: string
}

export const budget: BudgetStory[] = [
  { id: 1, section: 'News', kicker: 'Student Senate', title: 'Senate passes Union budget after three-hour debate', writer: 'Jamie Liu', editor: 'Elena Marsh', status: 'editing', words: 842, target: 900, photo: 'set', updated: '2 min ago', image: 'news-photo-16' },
  { id: 2, section: 'News', kicker: 'Campus', title: 'Shuttle routes change for finals week', writer: 'Owen Delgado', editor: 'Elena Marsh', status: 'copy', words: 512, target: 500, photo: 'in', updated: '18 min ago', image: 'news-photo-26' },
  { id: 3, section: 'News', kicker: 'Administration', title: 'Provost search narrows to three finalists', writer: 'Hana Sato', editor: 'Elena Marsh', status: 'drafting', words: 260, target: 800, photo: 'assigned', updated: '1 hr ago', image: 'news-photo-21' },
  { id: 4, section: 'News', kicker: 'Housing', title: 'Blitman renovation pushed to next fall', writer: 'Riley Chen', editor: 'Elena Marsh', status: 'pitched', words: 0, target: 600, photo: 'none', updated: 'Mon' },
  { id: 5, section: 'Features', kicker: 'Research', title: 'Inside the lab building low-cost prosthetic hands', writer: 'Avery Rao', editor: 'Leah Abrams', status: 'ready', words: 1430, target: 1400, photo: 'set', updated: '35 min ago', image: 'news-photo-23' },
  { id: 6, section: 'Features', kicker: 'Collar City Column', title: 'Downtown’s independent bookstore is looking for new readers', writer: 'Taylor Nguyen', editor: 'Leah Abrams', status: 'editing', words: 1105, target: 1000, photo: 'in', updated: '22 min ago', image: 'news-photo-24' },
  { id: 7, section: 'Features', kicker: 'Student Media', title: 'The campus radio DJs who broadcast at 3 a.m.', writer: 'Morgan Patel', editor: 'Leah Abrams', status: 'drafting', words: 640, target: 1200, photo: 'assigned', updated: '3 hr ago' },
  { id: 8, section: 'Opinion', kicker: 'Staff Editorial', title: 'Keep the dining halls open later during finals', writer: 'Editorial Board', editor: 'Isaac Brennan', status: 'copy', words: 610, target: 600, photo: 'none', updated: '9 min ago' },
  { id: 9, section: 'Opinion', kicker: 'Column', title: 'In defense of the 8 a.m. lecture', writer: 'Devin Okafor', editor: 'Isaac Brennan', status: 'ready', words: 780, target: 750, photo: 'none', updated: '1 hr ago' },
  { id: 10, section: 'Opinion', kicker: 'Letter to the Editor', title: 'The new shuttle schedule leaves night students stranded', writer: 'Guest', editor: 'Isaac Brennan', status: 'editing', words: 390, target: 400, photo: 'none', updated: '41 min ago' },
  { id: 11, section: 'Sports', kicker: 'Men’s Hockey', title: 'Engineers defeat Union at Houston Field House', writer: 'Sam Carter', editor: 'Sam Carter', status: 'published', words: 720, target: 700, photo: 'set', updated: 'Sat', image: 'news-photo-25' },
  { id: 12, section: 'Sports', kicker: 'Women’s Basketball', title: 'Late run lifts Engineers past Skidmore', writer: 'Sam Carter', editor: 'Sam Carter', status: 'editing', words: 455, target: 600, photo: 'in', updated: '12 min ago', image: 'news-photo-17' },
  { id: 13, section: 'Sports', kicker: 'Swimming', title: 'Relay team sets school record at Liberty League meet', writer: 'Isaac Brennan', editor: 'Sam Carter', status: 'drafting', words: 180, target: 500, photo: 'assigned', updated: '2 hr ago' },
]

export const needsMe = budget.filter((s) => s.status === 'editing' || s.status === 'copy').slice(0, 5)

export const counts = {
  total: budget.length,
  ready: budget.filter((s) => s.status === 'ready' || s.status === 'published').length,
  inEdit: budget.filter((s) => s.status === 'editing' || s.status === 'copy').length,
  drafting: budget.filter((s) => s.status === 'drafting' || s.status === 'pitched').length,
  photosMissing: budget.filter((s) => s.photo === 'assigned' || s.photo === 'none').length,
}

export const homepage = {
  lead: {
    kicker: 'Men’s Hockey',
    title: 'Engineers defeat Union at Houston Field House',
    image: 'news-photo-25',
    since: 'Lead since Sat 9:42 p.m.',
  },
  slots: [
    { kicker: 'Features', title: 'The dining hall chef who answers every comment card', image: 'news-photo-16' },
    { kicker: 'Opinion', title: 'Clear the paths before the first class', image: null },
    { kicker: 'News', title: 'Union food court reopens with longer hours', image: 'news-photo-20' },
    { kicker: 'Features', title: 'Game day, from the sidelines', image: 'news-photo-27' },
  ],
}

export const recentlyPublished = [
  { section: 'Sports' as Section, title: 'Engineers defeat Union at Houston Field House', who: 'Sam Carter', when: 'Sat 9:40 p.m.', views: '3.1k' },
  { section: 'Opinion' as Section, title: 'Notes from my last semester', who: 'Devin Okafor', when: 'Nov 25', views: '1.4k' },
  { section: 'Features' as Section, title: 'The dining hall chef who answers every comment card', who: 'Taylor Nguyen', when: 'Nov 24', views: '2.2k' },
  { section: 'Opinion' as Section, title: 'Clear the paths before the first class', who: 'Editorial Board', when: 'Nov 25', views: '980' },
  { section: 'Features' as Section, title: 'The student EMTs on call for every home game and concert', who: 'Morgan Patel', when: 'Nov 24', views: '1.7k' },
]

export const activity = [
  { who: 'Jamie Liu', initials: 'JL', what: 'edited', target: 'Senate passes Union budget after three-hour debate', when: '2 min' },
  { who: 'Isaac Brennan', initials: 'IB', what: 'sent to copy', target: 'Keep the dining halls open later during finals', when: '9 min' },
  { who: 'Sam Carter', initials: 'SC', what: 'uploaded 14 photos to', target: 'Women’s basketball vs Skidmore', when: '12 min' },
  { who: 'Leah Abrams', initials: 'LA', what: 'marked ready', target: 'Inside the lab building low-cost prosthetic hands', when: '35 min' },
  { who: 'Elena Marsh', initials: 'EM', what: 'left a note on', target: 'Shuttle routes change for finals week', when: '40 min' },
  { who: 'Morgan Patel', initials: 'MP', what: 'started', target: 'The campus radio DJs who broadcast at 3 a.m.', when: '3 hr' },
]

export const inbox = {
  letters: 3,
  opEds: 1,
  newsletter: 27,
  latest: 'Re: The housing lottery needs a clearer process',
}

export const recentPhotos = ['news-photo-17', 'news-photo-25', 'news-photo-27', 'news-photo-20', 'news-photo-15', 'news-photo-24']

export type StoryBlock =
  | { kind: 'p'; text: string }
  | { kind: 'h'; text: string }
  | { kind: 'quote'; text: string; who: string }

export const story = {
  section: 'News' as Section,
  kicker: 'Student Senate',
  title: 'Senate passes Union budget after three-hour debate',
  dek: 'The $14.2 million plan keeps the activity fee flat but cuts two club funding lines, a trade senators argued over until nearly midnight.',
  byline: ['Jamie Liu', 'Owen Delgado'],
  image: 'news-photo-16',
  caption: 'Students in the Union food court on Tuesday, the night the Senate met to vote on next year’s budget.',
  credit: 'Hana Sato / The Polytechnic',
  status: 'editing' as Status,
  words: 842,
  target: 900,
  saved: 'Saved 2 min ago',
  slug: 'senate-passes-union-budget',
  url: 'poly.rpi.edu/news/2026/12/senate-passes-union-budget',
  importedFrom: 'Google Docs: “Senate budget FINAL v3”',
  body: [
    { kind: 'p', text: 'The Student Senate approved the Rensselaer Union’s $14.2 million operating budget for next year on Tuesday night, ending a debate that ran past 11:30 p.m. and drew the largest gallery of the semester.' },
    { kind: 'p', text: 'The plan holds the student activity fee at its current level for a third straight year. To do it, the Union’s Executive Board cut funding lines for two clubs that had not filed spending reports since the spring, and trimmed the reserve for new club startups by $40,000.' },
    { kind: 'quote', text: 'Nobody in this room wanted to raise the fee in a year when everything else got more expensive. But keeping it flat meant someone had to give something up.', who: 'Grand Marshal Riley Chen' },
    { kind: 'p', text: 'Senators who opposed the cuts said the clubs had not been warned. Two members of the affected clubs spoke during public comment and said their treasurers had graduated without passing on the reporting deadlines.' },
    { kind: 'h', text: 'What changes next year' },
    { kind: 'p', text: 'Beyond the two club lines, most of the budget is unchanged. The largest increases go to the Union’s building operations, where utility costs rose 11 percent, and to the late-night programming series that started this fall.' },
    { kind: 'p', text: 'The budget now goes to the Institute for final approval, which usually comes in January. The Executive Board said it would reopen the club funding lines if the clubs file their reports before then.' },
  ] as StoryBlock[],
  checklist: [
    { label: 'Headline under 70 characters', done: true },
    { label: 'Summary written', done: true },
    { label: 'Lead photo with caption and credit', done: true },
    { label: 'Quotes checked against recording', done: false },
    { label: 'Copy desk read', done: false },
  ],
  notes: [
    { who: 'Elena Marsh', initials: 'EM', text: 'Confirm the 11% utility figure with the Union finance office before this goes to copy.', when: '40 min' },
    { who: 'Jamie Liu', initials: 'JL', text: 'Called them, waiting to hear back. Owen has the recording of the vote.', when: '22 min' },
  ],
  versions: [
    { who: 'Jamie Liu', when: '2 min ago', what: 'Edited body' },
    { who: 'Elena Marsh', when: '40 min ago', what: 'Changed headline' },
    { who: 'Owen Delgado', when: '1 hr ago', what: 'Pasted from Google Docs' },
  ],
}

export const nav = [
  { label: 'Today', icon: 'home' },
  { label: 'Stories', icon: 'doc', count: 13 },
  { label: 'Live', icon: 'live' },
  { label: 'Homepage', icon: 'layout' },
  { label: 'Sections', icon: 'grid' },
  { label: 'Photos', icon: 'photo' },
  { label: 'Inbox', icon: 'inbox', count: 4 },
  { label: 'People', icon: 'people' },
  { label: 'Settings', icon: 'gear' },
] as const

export type NavIcon = (typeof nav)[number]['icon']
