import { expect, it } from 'vitest'
import { toPublicArticle, toSpotlightArticle } from '../../lib/publicArticle'

const user = { id: 3, firstName: 'Ann', lastName: 'Lee', slug: 'ann-lee', email: 'ann@x.edu', roles: ['admin'], sessions: [{ id: 's', expiresAt: 'x' }], headshot: { id: 9, url: '/ann.jpg' } }
const article = {
  id: 1, title: {}, section: 'opinion', slug: 'a', authors: [user, 4], featuredImage: null,
  content: { root: { children: [{ type: 'upload', fields: { caption: 'Hi', credit: [user] }, value: { id: 1, url: '/x.jpg', photographer: user } }] } },
} as never

it.each([['the Opinion page', toSpotlightArticle], ['an article page', toPublicArticle]])('%s is sent nothing private about a writer', (_, trim) => {
  const out = JSON.stringify(trim(article))
  for (const secret of ['ann@x.edu', 'sessions', 'roles', 'expiresAt']) expect(out).not.toContain(secret)
  expect(out).toContain('"firstName":"Ann"')
  expect(out).toContain('/ann.jpg')
})
