import { createClient } from '@supabase/supabase-js'
import { Database } from '@/lib/db_types'
import { GlossarySearch } from '@/lib/glossary-search'
import { citationTargets, indexChapter } from '@/lib/treatise-citations'

// When the user names a glossary term, or an entry is concentrated on a
// phrase they used, that definition and the section named in its derivation
// line are the answer. Otherwise, a short chapter opening still helps a
// question that names a chapter without naming a term.

const CACHE_MS = 10 * 60 * 1000
const CHAPTER_OPENING_CHARS = 8000

export function treatiseContextMaxChars(override?: number) {
  if (typeof override === 'number' && override > 0) return override
  const value = Number.parseInt(process.env.TREATISE_CONTEXT_MAX_CHARS ?? '', 10)
  return Number.isFinite(value) && value > 0 ? value : 60_000
}

export function capTreatiseBlocks(blocks: string[], maxChars: number) {
  const kept: string[] = []
  const omitted: string[] = []
  let used = 0
  for (const block of blocks) {
    const next = used === 0 ? block.length : block.length + 7
    if (kept.length > 0 && used + next > maxChars) {
      omitted.push(block.split('\n', 1)[0].slice(0, 180))
      continue
    }
    if (kept.length === 0 && block.length > maxChars) {
      omitted.push(block.split('\n', 1)[0].slice(0, 180))
      continue
    }
    kept.push(block)
    used += next
  }
  let text = kept.join('\n\n---\n\n')
  if (omitted.length > 0) {
    const note = `Sections left out because the context cap was reached: ${omitted.join('; ')}. Do not claim these sections say nothing; they were not supplied.`
    text = `${text}\n\n${note}`.slice(0, maxChars)
  }
  return { text, omitted }
}

const TITLE_STOPWORDS = new Set([
  'about', 'after', 'against', 'and', 'architecture', 'between', 'chapter', 'from',
  'human', 'into', 'motivation', 'of', 'the', 'theory', 'their', 'through', 'under',
  'what', 'when', 'where', 'which', 'with', 'within', 'without', 'appendix'
])

export interface GlossaryMatch {
  slug: string
  term: string
  definition: string
  explanation: string
  derivation: string | null
  epistemic_status: string | null
}

interface ChapterSummary {
  slug: string
  label: string
  title: string
  titleWords: string[]
}

interface ChapterText extends ChapterSummary {
  markdown: string
}

interface HeadingSpan {
  id: string
  level: number
  start: number
  end: number
}

export interface TreatiseContextResult {
  text: string
  /** A glossary definition and the chapter that derives it are both attached. */
  grounded: boolean
  sectionIds: string[]
}

let glossaryCache: { at: number; rows: GlossaryMatch[] } | null = null
let chapterCache: { at: number; rows: ChapterSummary[] } | null = null

function client() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
}

function wordsOf(text: string) {
  return text.toLowerCase().match(/[a-z]+/g) ?? []
}

async function glossary() {
  if (glossaryCache && Date.now() - glossaryCache.at < CACHE_MS) return glossaryCache.rows
  const supabase = client()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('glossary_entries')
    .select('slug, term, definition, explanation, derivation, epistemic_status')
  if (error) throw new Error(`glossary_entries: ${error.message}`)
  const rows = (data ?? [])
    .filter(row => row.term.replace(/\s*\([^)]*\)\s*$/, '').trim().length >= 3)
    .map(row => ({
      slug: row.slug,
      term: row.term,
      definition: row.definition,
      explanation: row.explanation ?? '',
      derivation: row.derivation,
      epistemic_status: row.epistemic_status
    }))
  glossaryCache = { at: Date.now(), rows }
  return rows
}

async function chapters() {
  if (chapterCache && Date.now() - chapterCache.at < CACHE_MS) return chapterCache.rows
  const supabase = client()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('treatise_chapters')
    .select('slug, label, title')
    .order('position', { ascending: true })
  if (error) throw new Error(`treatise_chapters: ${error.message}`)
  const rows = (data ?? []).map(row => ({
    ...row,
    titleWords: wordsOf(row.title).filter(word => word.length >= 4 && !TITLE_STOPWORDS.has(word))
  }))
  const counts = new Map<string, number>()
  for (const row of rows) {
    for (const word of Array.from(new Set(row.titleWords))) counts.set(word, (counts.get(word) ?? 0) + 1)
  }
  for (const row of rows) row.titleWords = row.titleWords.filter(word => (counts.get(word) ?? 0) <= 2)
  chapterCache = { at: Date.now(), rows }
  return rows
}

function matchDefinitions(rows: GlossaryMatch[], text: string) {
  // Every named term, then up to three entries concentrated on a phrase in
  // the question. The derivation on each of those entries is what brings
  // the section in below.
  return GlossarySearch.matches(rows, text, { focusLimit: 3 }).map(hit => hit.document)
}

function matchChapters(rows: ChapterSummary[], text: string) {
  const named = new Set<string>()
  for (const match of Array.from(text.matchAll(/\bchapter\s+(\d{1,2})\b/gi))) named.add(String(Number(match[1])))
  for (const match of Array.from(text.matchAll(/\bappendix\s+(\d{1,2}[a-z]|[a-z])\b/gi))) {
    named.add(`appendix-${match[1].toLowerCase()}`)
  }
  const queryWords = new Set(
    wordsOf(text).flatMap(word => (word.endsWith('s') ? [word, word.slice(0, -1)] : [word]))
  )
  return rows
    .map(row => ({
      row,
      score: named.has(row.slug) ? 100 : row.titleWords.filter(word => queryWords.has(word)).length
    }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map(item => item.row)
}

function homeChapter(definitions: GlossaryMatch[]) {
  const counts = new Map<string, number>()
  let lead = ''
  for (const row of definitions) {
    for (const target of citationTargets(row.derivation ?? '')) {
      if (!lead) lead = target.slug
      counts.set(target.slug, (counts.get(target.slug) ?? 0) + 1)
    }
  }
  let best = ''
  let bestCount = 0
  for (const [slug, count] of Array.from(counts.entries())) {
    if (count > bestCount) {
      best = slug
      bestCount = count
    }
  }
  return best || lead
}

function headingSpans(markdown: string): HeadingSpan[] {
  return indexChapter('', markdown).map(section => ({
    id: section.id,
    level: section.level,
    start: section.start,
    end: section.end
  }))
}

function formatDefinition(row: GlossaryMatch) {
  const status = row.epistemic_status?.replace(/\s+/g, ' ').trim()
  return [
    `**${row.term}**`,
    status ? `Epistemic status: ${status}` : '',
    row.definition,
    row.explanation,
    row.derivation ? `Derivation: ${row.derivation}` : ''
  ]
    .filter(Boolean)
    .join('\n\n')
}

function formatChapter(chapter: ChapterText, body: string, note: string) {
  return `[Treatise, ${chapter.label}: ${chapter.title}]${note}\n\n${body.trim()}`
}

async function loadChapters(slugs: string[]) {
  const supabase = client()
  if (!supabase || slugs.length === 0) return []
  const { data, error } = await supabase
    .from('treatise_chapters')
    .select('slug, label, title, markdown')
    .in('slug', slugs)
  if (error) throw new Error(`treatise_chapters: ${error.message}`)
  return (data ?? []).map(row => ({ ...row, titleWords: [] as string[] }))
}

function citedSections(chapter: ChapterText, sections: string[]) {
  const spans = headingSpans(chapter.markdown)
  const wanted = new Set(sections)
  return spans
    .filter(span => wanted.has(span.id))
    .map(span =>
      formatChapter(chapter, chapter.markdown.slice(span.start, span.end), `, Section ${span.id}`)
    )
}

function neighbourSections(chapter: ChapterText, sections: string[], budget: number) {
  const spans = headingSpans(chapter.markdown)
  if (spans.length === 0) return []
  const wanted = new Set(sections)
  const seeds = spans.map((span, index) => (wanted.has(span.id) ? index : -1)).filter(index => index >= 0)
  const order = seeds.length > 0 ? seeds : [0]
  const chosen = new Set<number>(order)
  const ranked = spans
    .map((_, index) => ({
      index,
      distance: Math.min(...order.map(seed => Math.abs(index - seed)))
    }))
    .filter(item => !chosen.has(item.index))
    .sort((a, b) => a.distance - b.distance || a.index - b.index)

  let used = spans
    .filter(span => wanted.has(span.id))
    .reduce((sum, span) => sum + (span.end - span.start), 0)
  const extras: number[] = []
  for (const item of ranked) {
    const span = spans[item.index]
    const size = span.end - span.start
    if (used + size > budget) continue
    extras.push(item.index)
    used += size
  }
  return [...order, ...extras]
    .sort((a, b) => a - b)
    .map(index => {
      const span = spans[index]
      return formatChapter(chapter, chapter.markdown.slice(span.start, span.end), `, Section ${span.id}`)
    })
}

function chapterMaterial(definitions: GlossaryMatch[], loaded: ChapterText[], maxChars: number) {
  const bySlug = new Map(loaded.map(chapter => [chapter.slug, chapter]))
  const homeSlug = homeChapter(definitions)
  const home = bySlug.get(homeSlug)
  if (!home) return []

  const targets = definitions.flatMap(row => citationTargets(row.derivation ?? ''))
  const elsewhere = targets.filter(target => target.slug !== home.slug && target.section)
  const otherBlocks: string[] = []
  for (const target of elsewhere) {
    const chapter = bySlug.get(target.slug)
    if (!chapter) continue
    otherBlocks.push(...citedSections(chapter, [target.section]))
  }

  const homeSections = targets
    .filter(target => target.slug === home.slug && target.section)
    .map(target => target.section)
  const homeBlocks = neighbourSections(home, homeSections, maxChars)
  return [...homeBlocks, ...otherBlocks]
}

/**
 * Definitions and treatise text for this conversation.
 * `grounded` is true when a named term brought its definition and its chapter.
 */
export function extendContextSnapshot(
  previous: { text: string; sectionIds: string[] },
  fresh: { text: string; sectionIds: string[] },
  maxChars: number
) {
  const newIds = fresh.sectionIds.filter(id => !previous.sectionIds.includes(id))
  if (!fresh.text || newIds.length === 0) return previous
  const combined = `${previous.text}\n\n---\n\nAdditional sections:\n\n${fresh.text}`
  if (combined.length > maxChars) return previous
  return { text: combined, sectionIds: [...previous.sectionIds, ...newIds] }
}

function sectionIdsOf(text: string) {
  return Array.from(text.matchAll(/Section ([^\]\n]+)/g)).map(match => match[1])
}

export async function matchGlossary(text: string): Promise<GlossaryMatch[]> {
  const rows = await glossary()
  return matchDefinitions(rows, text)
}

export function definitionBlock(rows: GlossaryMatch[]) {
  if (rows.length === 0) return ''
  return (
    'Treatise Definitions [Treatise, Chapter 2]:\n\n' +
    rows.map(formatDefinition).join('\n\n---\n\n')
  )
}

export async function treatiseContext(text: string, maxChars = treatiseContextMaxChars()): Promise<TreatiseContextResult> {
  const [definitions, named] = await Promise.all([
    matchGlossary(text),
    chapters().then(rows => matchChapters(rows, text))
  ])

  const parts: string[] = []
  const definitionsText = definitionBlock(definitions)
  if (definitionsText) parts.push(definitionsText)

  let grounded = false
  if (definitions.length > 0) {
    const targets = definitions.flatMap(row => citationTargets(row.derivation ?? ''))
    const slugs = Array.from(new Set([homeChapter(definitions), ...targets.map(target => target.slug)].filter(Boolean)))
    const loaded = await loadChapters(slugs)
    const blocks = chapterMaterial(definitions, loaded, maxChars)
    grounded = blocks.length > 0
    parts.push(...blocks)
  } else if (named.length > 0) {
    const loaded = await loadChapters(named.map(row => row.slug))
    for (const chapter of loaded) {
      parts.push(
        formatChapter(chapter, chapter.markdown.slice(0, CHAPTER_OPENING_CHARS), ' (opening of the chapter)')
      )
    }
  }

  const capped = capTreatiseBlocks(parts, maxChars)
  return { text: capped.text, grounded, sectionIds: sectionIdsOf(capped.text) }
}
