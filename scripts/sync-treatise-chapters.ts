/**
 * Upsert the current treatise chapters into treatise_chapters.
 * Chapter 2 is the glossary and is not stored.
 * Then embed the chapters and glossary for chat retrieval (needs OPENAI_API_KEY).
 *
 *   TREATISE_DIR="/path/to/CORPUS/TREATISE" npx tsx scripts/sync-treatise-chapters.ts
 *
 * The scheduled run is the GitHub Action in the aim-treatise repo
 * (.github/workflows/publish-to-website.yml): weekly, or when Run workflow
 * is pressed. It sets TREATISE_DIR to its checkout. Locally the default is
 * the git clone.
 */
import { createHash } from 'crypto'
import { config } from 'dotenv'
import { readdir, readFile } from 'fs/promises'
import path from 'path'
import { createClient } from '@supabase/supabase-js'
import { prepareTreatiseMarkdown } from '../lib/treatise-render'
import { TreatiseTitle } from '../lib/treatise-title'
import { indexTreatise } from '../lib/rag/treatise-index'
import { syncSectionIndex } from '../lib/rag/section-index'
import { auditTreatiseDirectory } from './audit-treatise-citations'
import {
  buildCorpusIndex,
  diffChapterSections,
  SectionChange,
  splitCitations,
  treatiseSectionTarget,
  unresolvedCitations
} from '../lib/treatise-citations'
import { Database, Json } from '../lib/db_types'
import { GlossaryText } from '../lib/glossary-text'

config({ path: path.join(process.cwd(), '.env.local') })

const DEFAULT_DIR =
  '/Users/yuleguttenbeil/Documents/Cursor/aim-treatise/aim-treatise/CORPUS/TREATISE'

const FILE_NAME = /^(\d{6}) - (Chapter|Appendix) ([0-9]+[A-Z]?|[A-Z]) - .+\.md$/

const APPENDIX_POSITION: Record<string, number> = {
  A: 101,
  B: 102,
  C: 103,
  // 14A is the 261123 name of the appendix that was 12A. 12A stays so an
  // older file keeps the same slot if it is the one being published.
  '12A': 104,
  '14A': 104,
  '18A': 105,
  '18B': 106
}

interface SourceFile {
  date: string
  kind: 'Chapter' | 'Appendix'
  code: string
  fullPath: string
}

function describe(file: SourceFile) {
  if (file.kind === 'Chapter') {
    const number = Number(file.code)
    if (number === 2) return null
    return {
      slug: String(number),
      label: `Chapter ${number}`,
      part: number <= 14 ? 'I' : 'II',
      position: number
    }
  }
  const code = file.code.toUpperCase()
  return {
    slug: `appendix-${code.toLowerCase()}`,
    label: `Appendix ${code}`,
    part: 'appendix',
    position: APPENDIX_POSITION[code] ?? 180
  }
}

async function latestFiles(directory: string) {
  const names = await readdir(directory)
  const chosen = new Map<string, SourceFile>()
  for (const name of names) {
    const match = name.match(FILE_NAME)
    if (!match) continue
    const file: SourceFile = {
      date: match[1],
      kind: match[2] as 'Chapter' | 'Appendix',
      code: match[3],
      fullPath: path.join(directory, name)
    }
    const described = describe(file)
    if (!described) continue
    const current = chosen.get(described.slug)
    if (!current || file.date > current.date) chosen.set(described.slug, file)
  }
  return chosen
}

const LETTER_HEADING = /^[—–-]\s*.\s*[—–-]$/
const EXEMPT_HEADING =
  /^(Nomenclature|Reading Paths|How to Use|Common Confusions|Disaggregation Conventions|Epistemic Status Guide|USER GUIDE)\b/i

function glossarySlug(term: string) {
  return term
    .toLowerCase()
    .replace(/[()]/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export interface GlossaryDraft {
  term: string
  definition: string
  explanation: string
  derivation: string
  epistemic_status: string | null
  cross_references: string[]
}

/** Comma or semicolon, but not a comma inside parentheses such as "(wA, wI, wM)". */
export function splitCrossReferences(value: string) {
  const parts: string[] = []
  let buffer = ''
  let depth = 0
  for (const char of value.trim()) {
    if (char === '(') depth += 1
    else if (char === ')') depth = Math.max(0, depth - 1)
    if ((char === ',' || char === ';') && depth === 0) {
      const item = cleanCrossReference(buffer)
      if (item) parts.push(item)
      buffer = ''
      continue
    }
    buffer += char
  }
  const last = cleanCrossReference(buffer)
  if (last) parts.push(last)
  return parts
}

function cleanCrossReference(value: string) {
  return value
    .split(/\.\s+\*?(?:Canonical reference|See)\b/i)[0]
    .trim()
    .replace(/\.$/, '')
    .trim()
}

function definitionFrom(raw: string, term: string) {
  return GlossaryText.richDefinition(raw, term)
}

export function parseGlossaryEntries(markdown: string): GlossaryDraft[] {
  const entries: GlossaryDraft[] = []
  const parts = markdown.split(/^### /m).slice(1)
  for (const part of parts) {
    const newline = part.indexOf('\n')
    const heading = (newline === -1 ? part : part.slice(0, newline)).trim()
    if (!heading || LETTER_HEADING.test(heading) || EXEMPT_HEADING.test(heading)) continue
    const body = newline === -1 ? '' : part.slice(newline + 1)
    const stop = body.search(
      /^\*\*Explanation\.?\*\*|^\*Derivation:|^\*Epistemic Status:|^\*Cross-references:|^\*\*\*\s*$/m
    )
    const definition = definitionFrom(stop === -1 ? body : body.slice(0, stop), heading)
    const explanationMatch = body.match(
      /^\*\*Explanation\.?\*\*\s*([\s\S]*?)(?=^\*Derivation:|^\*Epistemic Status:|^\*Cross-references:|^\*\*\*\s*$)/m
    )
    const derivation = body.match(/^\*Derivation:\*\s*(.+)$/m)
    const status = body.match(/^\*Epistemic Status:\*\s*(.+)$/m)
    const refs = body.match(/^\*Cross-references:\*\s*(.+)$/m)
    entries.push({
      term: heading,
      definition,
      explanation: explanationMatch
        ? GlossaryText.breaks(explanationMatch[1])
        : '',
      derivation: derivation ? derivation[1].trim() : '',
      epistemic_status: status ? status[1].trim() : null,
      cross_references: refs ? splitCrossReferences(refs[1]) : []
    })
  }
  return entries
}

async function latestChapterTwo(directory: string) {
  const names = await readdir(directory)
  let chosen: SourceFile | null = null
  for (const name of names) {
    const match = name.match(FILE_NAME)
    if (!match || match[2] !== 'Chapter' || Number(match[3]) !== 2) continue
    const file: SourceFile = {
      date: match[1],
      kind: 'Chapter',
      code: match[3],
      fullPath: path.join(directory, name)
    }
    if (!chosen || file.date > chosen.date) chosen = file
  }
  return chosen
}

async function syncGlossaryDerivations(
  supabase: ReturnType<typeof createClient<Database>>,
  directory: string
) {
  const file = await latestChapterTwo(directory)
  if (!file) {
    console.log('glossary: no Chapter 2 file')
    return
  }
  const markdown = await readFile(file.fullPath, 'utf8')
  const source_sha = createHash('sha256').update(markdown).digest('hex')
  const parsed = parseGlossaryEntries(markdown)
  const { data, error } = await supabase
    .from('glossary_entries')
    .select('slug, term, definition, explanation, derivation, epistemic_status, cross_references, position')
  if (error) throw new Error(`glossary: ${error.message}`)

  const byTerm = new Map<
    string,
    {
      slug: string
      derivation: string | null
      definition: string
      explanation: string
      epistemic_status: string | null
      cross_references: string[]
      position: number
    }
  >()
  const bySlug = new Map<string, { slug: string; position: number }>()
  const occupied: { slug: string; term: string; position: number }[] = []
  for (const row of data ?? []) {
    const stored = {
      slug: row.slug,
      derivation: row.derivation,
      definition: row.definition,
      explanation: row.explanation,
      epistemic_status: row.epistemic_status,
      cross_references: row.cross_references ?? [],
      position: row.position
    }
    byTerm.set(row.term.trim().toLowerCase(), stored)
    bySlug.set(row.slug, stored)
    occupied.push({ slug: row.slug, term: row.term, position: row.position })
  }

  let updated = 0
  let inserted = 0
  const now = new Date().toISOString()
  for (const entry of parsed) {
    const stripped = entry.term.replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase()
    const row = byTerm.get(entry.term.toLowerCase()) ?? byTerm.get(stripped)
    if (!row) continue
    const same =
      row.definition.trim() === entry.definition &&
      row.explanation.trim() === entry.explanation &&
      (row.derivation ?? '').trim() === entry.derivation &&
      (row.epistemic_status ?? '') === (entry.epistemic_status ?? '') &&
      row.cross_references.join('\n') === entry.cross_references.join('\n')
    if (same) continue
    const { error: updateError } = await supabase
      .from('glossary_entries')
      .update({
        definition: entry.definition,
        explanation: entry.explanation,
        derivation: entry.derivation || null,
        epistemic_status: entry.epistemic_status,
        cross_references: entry.cross_references,
        source_sha,
        updated_at: now
      })
      .eq('slug', row.slug)
    if (updateError) throw new Error(`glossary ${row.slug}: ${updateError.message}`)
    updated += 1
  }

  const missing = parsed.filter(entry => {
    const stripped = entry.term.replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase()
    return !byTerm.has(entry.term.toLowerCase()) && !byTerm.has(stripped) && entry.definition
  })
  for (const entry of missing) {
    const letter = (entry.term.match(/[A-Za-z]/)?.[0] ?? '#').toUpperCase()
    const slug = glossarySlug(entry.term)
    occupied.sort((a, b) => a.position - b.position)
    const index = parsed.findIndex(item => item.term === entry.term)
    const later = parsed.slice(index + 1).find(item => {
      const stripped = item.term.replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase()
      return byTerm.has(item.term.toLowerCase()) || byTerm.has(stripped)
    })
    const laterRow = later
      ? byTerm.get(later.term.toLowerCase()) ??
        byTerm.get(later.term.replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase())
      : undefined
    const position = laterRow ? laterRow.position : (occupied[occupied.length - 1]?.position ?? 0) + 1
    if (laterRow) {
      const shifting = occupied
        .filter(row => row.position >= position)
        .sort((a, b) => b.position - a.position)
      for (let index = 0; index < shifting.length; index += 25) {
        const batch = shifting.slice(index, index + 25)
        await Promise.all(
          batch.map(async row => {
            row.position += 1
            const stored = bySlug.get(row.slug)
            if (stored) stored.position = row.position
            const { error: shiftError } = await supabase
              .from('glossary_entries')
              .update({ position: row.position })
              .eq('slug', row.slug)
            if (shiftError) throw new Error(`glossary position ${row.slug}: ${shiftError.message}`)
          })
        )
      }
    }
    const { error: insertError } = await supabase.from('glossary_entries').insert({
      slug,
      term: entry.term,
      letter,
      definition: entry.definition,
      explanation: entry.explanation,
      derivation: entry.derivation || null,
      epistemic_status: entry.epistemic_status,
      cross_references: entry.cross_references,
      notes: null,
      source_sha,
      position
    })
    if (insertError) throw new Error(`glossary insert ${entry.term}: ${insertError.message}`)
    const stored = {
      slug,
      derivation: entry.derivation,
      definition: entry.definition,
      explanation: entry.explanation,
      epistemic_status: entry.epistemic_status,
      cross_references: entry.cross_references,
      position
    }
    occupied.push({ slug, term: entry.term, position })
    byTerm.set(entry.term.toLowerCase(), stored)
    bySlug.set(slug, stored)
    inserted += 1
    console.log(`glossary added: ${entry.term}`)
  }

  console.log(
    `glossary  ${file.date}  ${updated} entries updated, ${inserted} entries added, ${parsed.length} in Chapter 2`
  )
  await refreshGlossaryCache()
}

/** Drop the cached index and term pages after the rows change. */
async function refreshGlossaryCache() {
  const secret = process.env.REVALIDATE_SECRET
  if (!secret) {
    console.log('glossary cache: REVALIDATE_SECRET not set, skipped')
    return
  }
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://aimtheory.org').replace(/\/$/, '')
  const response = await fetch(`${site}/api/revalidate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}` }
  })
  if (!response.ok) throw new Error(`glossary cache: ${response.status}`)
  console.log('glossary cache revalidated')
}

function citesSection(markdown: string, sectionId: string) {
  return splitCitations(markdown).some(part => {
    if (!part.href) return false
    return treatiseSectionTarget(part.href)?.section === sectionId
  })
}

function reportChanges(changes: SectionChange[], incoming: { label: string; markdown: string }[]) {
  const moves = changes.filter(change => change.toSection)
  const deletions = changes.filter(change => !change.toSection)
  if (moves.length > 0) {
    console.log('section moves')
    for (const move of moves) {
      console.log(`  ${move.fromSlug}  ${move.fromSection} -> ${move.toSection}  ${move.text}`)
      const mentions = incoming.filter(chapter => citesSection(chapter.markdown, move.fromSection)).map(chapter => chapter.label)
      if (mentions.length > 0) console.log(`    still cited in ${mentions.join(', ')}`)
    }
  }
  if (deletions.length > 0) {
    console.log('section removals')
    for (const removal of deletions.slice(0, 30)) {
      console.log(`  ${removal.fromSlug}  ${removal.fromSection}  ${removal.text}`)
    }
    if (deletions.length > 30) console.log(`  … ${deletions.length - 30} more`)
  }
}

/** Headwords used to keep defined-term capitals when a chapter title is in caps. */
async function glossaryTermsForTitles(
  supabase: ReturnType<typeof createClient<Database>>,
  directory: string
) {
  const terms: string[] = []
  const seen = new Set<string>()
  const add = (term: string) => {
    const text = term.trim()
    if (!text || seen.has(text)) return
    seen.add(text)
    terms.push(text)
  }
  const file = await latestChapterTwo(directory)
  if (file) {
    const markdown = await readFile(file.fullPath, 'utf8')
    for (const entry of parseGlossaryEntries(markdown)) add(entry.term)
  }
  const { data, error } = await supabase.from('glossary_entries').select('term')
  if (error) console.log(`glossary titles: ${error.message}`)
  else for (const row of data ?? []) add(row.term)
  return terms
}

async function main() {
  const directory = process.env.TREATISE_DIR || DEFAULT_DIR
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Supabase URL and service role key are required')

  const files = await latestFiles(directory)
  if (files.size === 0) throw new Error(`No treatise chapters in ${directory}`)

  const supabase = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  })

  if (process.argv.includes('--glossary-only')) {
    await syncGlossaryDerivations(supabase, directory)
    console.log('glossary only')
    return
  }

  const incoming: {
    slug: string
    label: string
    markdown: string
    date: string
    described: NonNullable<ReturnType<typeof describe>>
  }[] = []
  for (const file of Array.from(files.values())) {
    const described = describe(file)
    if (!described) continue
    incoming.push({
      slug: described.slug,
      label: described.label,
      markdown: await readFile(file.fullPath, 'utf8'),
      date: file.date,
      described
    })
  }

  const { data: stored, error: storedError } = await supabase
    .from('treatise_chapters')
    .select('slug, title, markdown, source_sha, source_date')
  if (storedError) throw new Error(storedError.message)
  const storedRows = stored ?? []
  const current = new Map(
    storedRows.map(row => [
      row.slug,
      { sha: row.source_sha, date: row.source_date, title: row.title }
    ])
  )

  const previousIndex = buildCorpusIndex(storedRows)
  const nextIndex = buildCorpusIndex(incoming)
  const changes: SectionChange[] = []
  if (storedRows.length > 0) {
    const storedBySlug = new Map(storedRows.map(row => [row.slug, row.markdown]))
    for (const chapter of incoming) {
      const previous = storedBySlug.get(chapter.slug)
      if (previous === undefined) continue
      const diff = diffChapterSections(chapter.slug, previous, chapter.markdown)
      changes.push(...diff.moves, ...diff.deletions)
    }
    reportChanges(changes, incoming)
    const previousUnresolved = storedRows.reduce(
      (sum, row) => sum + unresolvedCitations(row.markdown, previousIndex).length,
      0
    )
    const nextUnresolved = incoming.reduce(
      (sum, chapter) => sum + unresolvedCitations(chapter.markdown, nextIndex).length,
      0
    )
    console.log(`citations  ${nextUnresolved} unresolved, was ${previousUnresolved}`)
    if (nextUnresolved > previousUnresolved) {
      console.error(`refusing to publish: unresolved citations rose from ${previousUnresolved} to ${nextUnresolved}`)
      for (const chapter of incoming) {
        const misses = unresolvedCitations(chapter.markdown, nextIndex)
        for (const miss of misses.slice(0, 8)) console.error(`  ${chapter.label}  ${miss.text}`)
      }
      process.exit(1)
    }
  }

  const glossaryTerms = await glossaryTermsForTitles(supabase, directory)
  const slugs: string[] = []
  for (const chapter of incoming) {
    const { slug, described } = chapter
    const markdown = chapter.markdown
    const source_sha = createHash('sha256').update(markdown).digest('hex')
    const existing = current.get(slug)
    const title = TreatiseTitle.fromMarkdown(markdown, described.label, glossaryTerms)
    slugs.push(slug)
    // The chapter text can be unchanged while the stored title is still in capitals.
    if (
      existing &&
      existing.sha === source_sha &&
      existing.date === chapter.date &&
      existing.title === title
    ) {
      console.log(`${described.label}  ${chapter.date}  unchanged`)
      continue
    }
    const prepared = prepareTreatiseMarkdown(markdown)
    const row = {
      slug,
      title,
      label: described.label,
      part: described.part,
      markdown,
      headings: prepared.headings as unknown as Json,
      source_sha,
      source_date: chapter.date,
      position: described.position,
      updated_at: new Date().toISOString()
    }
    const { error } = await supabase.from('treatise_chapters').upsert(row, { onConflict: 'slug' })
    if (error) throw new Error(`${slug}: ${error.message}`)
    console.log(`${described.label}  ${chapter.date}  ${prepared.headings.length} headings`)
  }

  if (changes.length > 0) {
    const { error: moveError } = await supabase.from('treatise_section_moves').insert(
      changes.map(change => ({
        from_section: change.fromSection,
        from_slug: change.fromSlug,
        to_section: change.toSection,
        to_slug: change.toSlug
      }))
    )
    if (moveError) throw new Error(`section moves: ${moveError.message}`)
    console.log(`recorded ${changes.length} section changes`)
  }

  await syncGlossaryDerivations(supabase, directory)

  const { data: existing, error: listError } = await supabase.from('treatise_chapters').select('slug')
  if (listError) throw new Error(listError.message)
  const stale = (existing ?? []).map(row => row.slug).filter(slug => !slugs.includes(slug))
  if (stale.length > 0) {
    const { error } = await supabase.from('treatise_chapters').delete().in('slug', stale)
    if (error) throw new Error(error.message)
    console.log('removed', stale.join(', '))
  }
  console.log(`synced ${slugs.length} chapters`)
  await auditTreatiseDirectory(directory)

  if (!process.env.OPENAI_API_KEY) {
    console.log('chat index: OPENAI_API_KEY not set, skipped')
    return
  }
  const index = await indexTreatise(supabase)
  console.log(
    `chat index  ${index.indexed.length} embedded, ${index.unchanged.length} unchanged, ${index.removed.length} removed`
  )
  await syncSectionIndex(supabase)
}

const entry = process.argv[1] || ''
if (entry.includes('sync-treatise-chapters')) {
  main().catch(error => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  })
}
