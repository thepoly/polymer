// Word-level diff of two snippets of HTML, returned as HTML with <del> and
// <ins> around the words that changed. Tags are dropped; the text keeps its
// entity escaping, so the result is safe to render as is.

const strip = (html: string): string => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

export function wordDiff(beforeHtml: string, afterHtml: string): string {
  const before = strip(beforeHtml).split(' ').filter(Boolean).slice(0, 600)
  const after = strip(afterHtml).split(' ').filter(Boolean).slice(0, 600)

  // Longest common subsequence table.
  const rows = before.length + 1
  const cols = after.length + 1
  const table = new Uint16Array(rows * cols)
  for (let i = before.length - 1; i >= 0; i -= 1) {
    for (let j = after.length - 1; j >= 0; j -= 1) {
      table[i * cols + j] =
        before[i] === after[j] ? table[(i + 1) * cols + j + 1] + 1 : Math.max(table[(i + 1) * cols + j], table[i * cols + j + 1])
    }
  }

  const parts: { kind: 'same' | 'del' | 'ins'; words: string[] }[] = []
  const push = (kind: 'same' | 'del' | 'ins', word: string) => {
    const last = parts[parts.length - 1]
    if (last && last.kind === kind) last.words.push(word)
    else parts.push({ kind, words: [word] })
  }

  let i = 0
  let j = 0
  while (i < before.length && j < after.length) {
    if (before[i] === after[j]) {
      push('same', before[i])
      i += 1
      j += 1
    } else if (table[(i + 1) * cols + j] >= table[i * cols + j + 1]) {
      push('del', before[i])
      i += 1
    } else {
      push('ins', after[j])
      j += 1
    }
  }
  while (i < before.length) push('del', before[i++])
  while (j < after.length) push('ins', after[j++])

  return parts
    .map((part) => {
      const text = part.words.join(' ')
      return part.kind === 'same' ? text : `<${part.kind}>${text}</${part.kind}>`
    })
    .join(' ')
}
