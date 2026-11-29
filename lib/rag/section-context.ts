import { treatisePath } from '@/lib/treatise-citations'

export type SectionIndex = {
  schema_version: 1
  built_at: string
  source_commit: string
  edition: string
  chunk_chars: number
  counts: {
    documents: number
    sections: number
    chunks: number
    terms: number
    terms_with_home: number
    unresolved_citation_ids: number
  }
  documents: {
    doc_slug: string
    doc_label: string
    title: string
    part: 'I' | 'II' | 'appendix'
    kind: 'chapter' | 'appendix' | 'glossary'
    source_date: string
    content_sha: string
  }[]
  terms: {
    term: string
    slug: string
    derivation: string
    entry: string
    homes: string[]
  }[]
  sections: SectionRecord[]
}

export type SectionRecord = {
  id: string
  doc_slug: string
  doc_label: string
  doc_title: string
  kind: 'chapter' | 'appendix' | 'glossary'
  section: string | null
  heading: string
  level: number
  path: string[]
  anchor: string
  position: number
  text: string
  chars: number
  content_sha: string
  embed_header: string
  chunks: { index: number; start: number; end: number }[]
  terms: string[]
  defines: string[]
  cites: string[]
}

export type StoredSection = {
  id: string
  doc_slug: string
  doc_label: string
  doc_title: string
  kind: string
  section: string | null
  heading: string
  anchor: string
  body: string
}

/** A new count may replace the stored one when the table is empty or the two are within 20%. */
export function sectionCountAccepted(incoming: number, stored: number) {
  if (stored <= 0) return true
  const ratio = incoming / stored
  return ratio >= 0.8 && ratio <= 1.2
}

export function readSectionIndex(value: unknown): { index: SectionIndex } | { error: string } {
  if (!value || typeof value !== 'object') {
    return { error: 'section index: file was not an object, left unchanged' }
  }
  const index = value as Partial<SectionIndex>
  if (index.schema_version !== 1) {
    return {
      error: `section index: schema_version is ${String(index.schema_version)}, left unchanged`
    }
  }
  if (!Array.isArray(index.sections) || !Array.isArray(index.terms)) {
    return { error: 'section index: sections or terms missing, left unchanged' }
  }
  if (typeof index.edition !== 'string' || !index.edition) {
    return { error: 'section index: edition missing, left unchanged' }
  }
  const ids = index.sections.map(section => section?.id)
  if (ids.some(id => typeof id !== 'string' || !id) || new Set(ids).size !== ids.length) {
    return { error: 'section index: section ids are missing or repeated, left unchanged' }
  }
  return { index: index as SectionIndex }
}

export function chunkEmbeddingInput(
  section: { embed_header: string; text: string },
  chunk: { start: number; end: number }
) {
  return `${section.embed_header}\n\n${section.text.slice(chunk.start, chunk.end)}`
}

export function sectionNeedsEmbed(
  stored: { sha: string; count: number } | undefined,
  section: { content_sha: string; chunks: unknown[] }
) {
  if (section.chunks.length === 0) return Boolean(stored && stored.count > 0)
  if (!stored || stored.count === 0) return true
  if (stored.count !== section.chunks.length) return true
  return stored.sha !== section.content_sha
}

export function sectionLink(section: {
  doc_slug: string
  doc_label: string
  heading: string
  anchor: string
}) {
  return `[${section.doc_label}, Section ${section.heading}](${treatisePath(section.doc_slug, section.anchor)})`
}

export function stripEmbedHeader(chunkText: string) {
  if (!chunkText.startsWith('[Treatise,')) return chunkText
  const split = chunkText.indexOf('\n\n')
  return split >= 0 ? chunkText.slice(split + 2) : chunkText
}

/**
 * Whole sections until the character budget is spent. A section that does not
 * fit contributes its best-matching chunks, already ordered by the caller.
 */
export async function fitSectionBlocks(
  sections: StoredSection[],
  maxChars: number,
  chunksOf: (section: StoredSection) => Promise<string[]>
) {
  const blocks: string[] = []
  const sectionIds: string[] = []
  let used = 0
  for (const section of sections) {
    const header = sectionLink(section)
    const body = section.body.trim()
    const whole = body ? `${header}\n\n${body}` : header
    const gap = blocks.length === 0 ? 0 : 7
    if (used + gap + whole.length <= maxChars) {
      blocks.push(whole)
      sectionIds.push(section.id)
      used += gap + whole.length
      continue
    }
    const partial = fitChunks(header, await chunksOf(section), maxChars - used - gap)
    if (partial) {
      blocks.push(partial)
      sectionIds.push(section.id)
    }
    break
  }
  return { blocks, sectionIds }
}

function fitChunks(header: string, chunks: string[], remaining: number) {
  if (remaining < header.length) return null
  let piece = header
  let added = false
  for (const chunk of chunks) {
    const text = chunk.trim()
    if (!text) continue
    const addition = `\n\n${text}`
    if (piece.length + addition.length > remaining) break
    piece += addition
    added = true
  }
  return added ? piece : null
}
