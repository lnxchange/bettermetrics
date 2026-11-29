import { access, readFile } from 'fs/promises'
import { OpenAIEmbeddings } from '@langchain/openai'
import { createClient } from '@supabase/supabase-js'

import { Database } from '@/lib/db_types'
import {
  chunkEmbeddingInput,
  readSectionIndex,
  sectionCountAccepted,
  sectionNeedsEmbed,
  SectionIndex,
  SectionRecord
} from '@/lib/rag/section-context'

type Client = ReturnType<typeof createClient<Database>>

const PAGE = 1000
const EMBED_BATCH = 80

async function loadSectionIndexFile(): Promise<unknown | null> {
  const path = process.env.SECTION_INDEX_PATH
  if (path) {
    try {
      await access(path)
      return JSON.parse(await readFile(path, 'utf8'))
    } catch (error) {
      const missing = error instanceof Error && 'code' in error && error.code === 'ENOENT'
      if (!missing) {
        console.error('section index: SECTION_INDEX_PATH could not be read, left unchanged')
        return null
      }
      console.log('section index: SECTION_INDEX_PATH is not a file, trying the public copy')
    }
  }
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  if (!base) {
    console.log('section index: no file available, left unchanged')
    return null
  }
  const url = `${base.replace(/\/$/, '')}/storage/v1/object/public/treatise-ebooks/treatise-sections.json`
  try {
    const response = await fetch(url)
    if (!response.ok) {
      console.log(`section index: public file returned ${response.status}, left unchanged`)
      return null
    }
    return await response.json()
  } catch {
    console.log('section index: public file could not be fetched, left unchanged')
    return null
  }
}

async function eachPage<T>(
  read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
) {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await read(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    const page = data ?? []
    rows.push(...page)
    if (page.length < PAGE) break
  }
  return rows
}

function sectionRow(section: SectionRecord, edition: string) {
  return {
    id: section.id,
    doc_slug: section.doc_slug,
    doc_label: section.doc_label,
    doc_title: section.doc_title,
    kind: section.kind,
    section: section.section,
    heading: section.heading,
    level: section.level,
    path: section.path,
    anchor: section.anchor,
    position: section.position,
    body: section.text,
    content_sha: section.content_sha,
    terms: section.terms,
    defines: section.defines,
    cites: section.cites,
    edition
  }
}

async function upsertSections(supabase: Client, index: SectionIndex) {
  const rows = index.sections.map(section => sectionRow(section, index.edition))
  for (let start = 0; start < rows.length; start += 200) {
    const { error } = await supabase.from('treatise_sections').upsert(rows.slice(start, start + 200), {
      onConflict: 'id'
    })
    if (error) throw new Error(`treatise_sections: ${error.message}`)
  }
}

async function storedChunks(supabase: Client) {
  const rows = await eachPage<{ section_id: string; content_sha: string }>((from, to) =>
    supabase.from('treatise_section_chunks').select('section_id, content_sha').range(from, to)
  )
  const stored = new Map<string, { sha: string; count: number }>()
  for (const row of rows) {
    const current = stored.get(row.section_id)
    if (!current) stored.set(row.section_id, { sha: row.content_sha, count: 1 })
    else {
      current.count += 1
      if (current.sha !== row.content_sha) current.sha = ''
    }
  }
  return stored
}

async function embedTexts(texts: string[]) {
  const embeddings = new OpenAIEmbeddings({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: 'text-embedding-3-large',
    dimensions: 1536
  })
  const vectors: number[][] = []
  for (let start = 0; start < texts.length; start += EMBED_BATCH) {
    const batch = texts.slice(start, start + EMBED_BATCH)
    vectors.push(...(await embeddings.embedDocuments(batch)))
  }
  return vectors
}

async function writeChunks(
  supabase: Client,
  section: SectionRecord,
  texts: string[],
  vectors: number[][]
) {
  if (texts.length === 0) {
    const { error } = await supabase.from('treatise_section_chunks').delete().eq('section_id', section.id)
    if (error) throw new Error(`${section.id}: ${error.message}`)
    return
  }
  const rows = texts.map((chunkText, index) => ({
    section_id: section.id,
    chunk_index: section.chunks[index].index,
    chunk_text: chunkText,
    content_sha: section.content_sha,
    embedding: `[${vectors[index].join(',')}]`
  }))
  const { error } = await supabase.from('treatise_section_chunks').upsert(rows, {
    onConflict: 'section_id,chunk_index'
  })
  if (error) throw new Error(`${section.id}: ${error.message}`)
  const keep = section.chunks.map(chunk => chunk.index)
  const { error: extra } = await supabase
    .from('treatise_section_chunks')
    .delete()
    .eq('section_id', section.id)
    .not('chunk_index', 'in', `(${keep.join(',')})`)
  if (extra) throw new Error(`${section.id}: ${extra.message}`)
}

async function embedChanged(supabase: Client, sections: SectionRecord[]) {
  const stored = await storedChunks(supabase)
  const changed = sections.filter(section => sectionNeedsEmbed(stored.get(section.id), section))
  const toEmbed = changed.filter(section => section.chunks.length > 0)
  if (toEmbed.length > 0 && !process.env.OPENAI_API_KEY) {
    throw new Error('section index: OPENAI_API_KEY is required to embed changed sections')
  }
  const jobs = toEmbed.map(section => ({
    section,
    texts: section.chunks.map(chunk => chunkEmbeddingInput(section, chunk))
  }))
  const vectors = await embedTexts(jobs.flatMap(job => job.texts))
  let cursor = 0
  let chunks = 0
  for (const job of jobs) {
    const slice = vectors.slice(cursor, cursor + job.texts.length)
    cursor += job.texts.length
    await writeChunks(supabase, job.section, job.texts, slice)
    chunks += job.texts.length
  }
  for (const section of changed) {
    if (section.chunks.length === 0) await writeChunks(supabase, section, [], [])
  }
  return { sections: toEmbed.length, chunks }
}

function homeRows(index: SectionIndex) {
  const ids = new Set(index.sections.map(section => section.id))
  const rows: { term_slug: string; section_id: string; rank: number }[] = []
  let skipped = 0
  for (const term of index.terms) {
    const seen = new Set<string>()
    term.homes.forEach((sectionId, rank) => {
      if (!ids.has(sectionId) || seen.has(sectionId)) {
        skipped += 1
        return
      }
      seen.add(sectionId)
      rows.push({ term_slug: term.slug, section_id: sectionId, rank })
    })
  }
  if (skipped > 0) console.log(`section index: ${skipped} term homes were not sections in the file`)
  return rows
}

async function replaceHomes(supabase: Client, index: SectionIndex) {
  const rows = homeRows(index)
  for (let start = 0; start < rows.length; start += 500) {
    const { error } = await supabase.from('treatise_term_homes').upsert(rows.slice(start, start + 500), {
      onConflict: 'term_slug,section_id'
    })
    if (error) throw new Error(`treatise_term_homes: ${error.message}`)
  }
  const keep = new Set(rows.map(row => `${row.term_slug}\t${row.section_id}`))
  const existing = await eachPage<{ term_slug: string; section_id: string }>((from, to) =>
    supabase.from('treatise_term_homes').select('term_slug, section_id').range(from, to)
  )
  const stale = existing.filter(row => !keep.has(`${row.term_slug}\t${row.section_id}`))
  for (const row of stale) {
    const { error } = await supabase
      .from('treatise_term_homes')
      .delete()
      .eq('term_slug', row.term_slug)
      .eq('section_id', row.section_id)
    if (error) throw new Error(`treatise_term_homes: ${error.message}`)
  }
}

async function deleteMissing(supabase: Client, index: SectionIndex) {
  const keep = new Set(index.sections.map(section => section.id))
  const existing = await eachPage<{ id: string }>((from, to) =>
    supabase.from('treatise_sections').select('id').range(from, to)
  )
  const stale = existing.map(row => row.id).filter(id => !keep.has(id))
  for (let start = 0; start < stale.length; start += 200) {
    const { error } = await supabase.from('treatise_sections').delete().in('id', stale.slice(start, start + 200))
    if (error) throw new Error(`treatise_sections: ${error.message}`)
  }
  return stale.length
}

/**
 * Replace the section index from the publish file. A missing file, a schema
 * other than version 1, or a count more than 20% off the stored count leaves
 * the tables as they are.
 */
export async function syncSectionIndex(supabase: Client) {
  const value = await loadSectionIndexFile()
  if (value === null) return
  const parsed = readSectionIndex(value)
  if ('error' in parsed) {
    console.error(parsed.error)
    return
  }
  const index = parsed.index
  const { count, error: countError } = await supabase
    .from('treatise_sections')
    .select('id', { count: 'exact', head: true })
  if (countError) throw new Error(`treatise_sections: ${countError.message}`)
  const stored = count ?? 0
  if (!sectionCountAccepted(index.sections.length, stored)) {
    console.error(
      `section index: ${index.sections.length} sections is outside 20% of the stored ${stored}, left unchanged`
    )
    return
  }
  await upsertSections(supabase, index)
  const embedded = await embedChanged(supabase, index.sections)
  await replaceHomes(supabase, index)
  const removed = await deleteMissing(supabase, index)
  console.log(
    `section index  ${index.sections.length} upserted, ${embedded.sections} re-embedded, ${embedded.chunks} chunks embedded, ${removed} removed`
  )
}
