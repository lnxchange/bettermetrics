import { OpenAIEmbeddings } from '@langchain/openai'
import { createClient } from '@supabase/supabase-js'

import { Database } from '@/lib/db_types'
import { definitionBlock, GlossaryMatch, TreatiseContextResult } from '@/lib/rag/treatise-context'
import { fitSectionBlocks, StoredSection, stripEmbedHeader } from '@/lib/rag/section-context'

let embeddings: OpenAIEmbeddings | null = null

function embedder() {
  if (!embeddings) {
    embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: 'text-embedding-3-large',
      dimensions: 1536
    })
  }
  return embeddings
}

export function embedChatQuery(query: string) {
  return embedder().embedQuery(query)
}

function client() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
}

async function homeIds(
  supabase: NonNullable<ReturnType<typeof client>>,
  definitions: GlossaryMatch[]
) {
  const slugs = definitions.map(row => row.slug).filter(Boolean)
  if (slugs.length === 0) return []
  const { data, error } = await supabase
    .from('treatise_term_homes')
    .select('term_slug, section_id, rank')
    .in('term_slug', slugs)
  if (error) throw new Error(`treatise_term_homes: ${error.message}`)
  const bySlug = new Map<string, { section_id: string; rank: number }[]>()
  for (const row of data ?? []) {
    const list = bySlug.get(row.term_slug) ?? []
    list.push(row)
    bySlug.set(row.term_slug, list)
  }
  const ids: string[] = []
  const seen = new Set<string>()
  for (const definition of definitions) {
    const homes = (bySlug.get(definition.slug) ?? []).slice().sort((a, b) => a.rank - b.rank)
    for (const home of homes) {
      if (seen.has(home.section_id)) continue
      seen.add(home.section_id)
      ids.push(home.section_id)
    }
  }
  return ids
}

async function loadSections(
  supabase: NonNullable<ReturnType<typeof client>>,
  ids: string[]
) {
  if (ids.length === 0) return []
  const { data, error } = await supabase
    .from('treatise_sections')
    .select('id, doc_slug, doc_label, doc_title, kind, section, heading, anchor, body')
    .in('id', ids)
  if (error) throw new Error(`treatise_sections: ${error.message}`)
  const byId = new Map((data ?? []).map(row => [row.id, row as StoredSection]))
  return ids.flatMap(id => {
    const row = byId.get(id)
    return row ? [row] : []
  })
}

async function bestChunks(
  supabase: NonNullable<ReturnType<typeof client>>,
  sectionId: string,
  embedding: number[]
) {
  const { data, error } = await supabase.rpc('treatise_section_best_chunks', {
    target_section_id: sectionId,
    query_embedding: embedding,
    match_count: 8
  })
  if (error) throw new Error(`treatise_section_best_chunks: ${error.message}`)
  return (data ?? []).map(row => stripEmbedHeader(row.chunk_text))
}

/**
 * Named terms go to their derivation homes. Every other question is reciprocal
 * rank fusion over the section chunks and the section text.
 */
export async function retrieveTreatiseSections(options: {
  query: string
  embedding: number[]
  definitions: GlossaryMatch[]
  maxChars: number
}): Promise<TreatiseContextResult> {
  const supabase = client()
  const lead = definitionBlock(options.definitions)
  if (!supabase) return { text: lead, grounded: false, sectionIds: [] }

  const ids =
    options.definitions.length > 0
      ? await homeIds(supabase, options.definitions)
      : await matchedIds(supabase, options.query, options.embedding)
  const sections = await loadSections(supabase, ids)
  const fitted = await fitSectionBlocks(sections, options.maxChars, section =>
    bestChunks(supabase, section.id, options.embedding)
  )
  const parts = [lead, ...fitted.blocks].filter(Boolean)
  return {
    text: parts.join('\n\n---\n\n'),
    grounded: options.definitions.length > 0 && fitted.sectionIds.length > 0,
    sectionIds: fitted.sectionIds
  }
}

async function matchedIds(
  supabase: NonNullable<ReturnType<typeof client>>,
  query: string,
  embedding: number[]
) {
  const { data, error } = await supabase.rpc('match_treatise_sections', {
    query_embedding: embedding,
    query_text: query,
    match_count: 8
  })
  if (error) throw new Error(`match_treatise_sections: ${error.message}`)
  return (data ?? []).map(row => row.section_id)
}
