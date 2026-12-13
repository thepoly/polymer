import React from 'react'
import Graph from '@/components/Interactive/Graph'
import { displayGraph, graphExists, readSettings, validName } from '@/lib/graph/store'

/**
 * A graph block in an article's body: the saved graph of that name, drawn live. It reads
 * the graph file on the server as the page is rendered. A name that no longer has a graph
 * draws nothing, so a deleted graph never breaks the article around it. `drawn` is a graph
 * that isn't on the website yet, in a story being previewed.
 */
export function ArticleGraph({ name, drawn }: { name: unknown; drawn?: unknown }) {
  if (!validName(name)) return null
  let spec
  try {
    if (drawn && typeof drawn === 'object') spec = drawn as ReturnType<typeof displayGraph>
    else if (!graphExists(name)) return null
    else spec = displayGraph(name)
  } catch {
    return null
  }
  return (
    <div className="article-graph" data-graph={name}>
      <Graph spec={spec} settings={readSettings()} />
    </div>
  )
}
