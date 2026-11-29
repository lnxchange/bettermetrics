import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  chunkEmbeddingInput,
  fitSectionBlocks,
  readSectionIndex,
  sectionCountAccepted,
  sectionLink,
  sectionNeedsEmbed,
  type SectionIndex
} from '../lib/rag/section-context'

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message)
}

const fixturePath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/sample-treatise-sections.json')
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8')) as SectionIndex

const parsed = readSectionIndex(fixture)
assert(!('error' in parsed), 'the sample index is schema version 1')
if ('error' in parsed) throw new Error(parsed.error)
const index = parsed.index

assert(index.sections.length === 5, 'the sample has five sections')
assert(index.terms.length === 2, 'the sample has two terms')
const rejected = readSectionIndex({ ...fixture, schema_version: 2 })
assert('error' in rejected && rejected.error.includes('left unchanged'), 'another schema is refused')

const foundBelief = index.sections.find(section => section.id === '4#4.3.6')
assert(Boolean(foundBelief), 'chapter 4 section 4.3.6 is in the sample')
if (!foundBelief) throw new Error('missing section')
const belief = foundBelief
const chunk = belief.chunks[0]
const embedded = chunkEmbeddingInput(belief, chunk)
assert(
  embedded === `${belief.embed_header}\n\n${belief.text.slice(chunk.start, chunk.end)}`,
  'a chunk is the heading chain, a blank line, and the slice'
)
assert(
  sectionLink(belief) === '[Chapter 4, Section 4.3.6 The Belief Register](/treatise/chapter-4#4.3.6)',
  'a chapter section links to its heading'
)

const foundEntry = index.sections.find(section => section.id === '2#belief-register')
assert(Boolean(foundEntry), 'the glossary entry is in the sample')
if (!foundEntry) throw new Error('missing glossary section')
const entry = foundEntry
assert(
  sectionLink(entry) === '[Chapter 2, Section Belief Register](/glossary#belief-register)',
  'a chapter 2 section links to the glossary'
)

assert(sectionCountAccepted(100, 0), 'an empty table accepts the first index')
assert(sectionCountAccepted(80, 100), 'twenty percent fewer is accepted')
assert(sectionCountAccepted(120, 100), 'twenty percent more is accepted')
assert(!sectionCountAccepted(79, 100), 'more than twenty percent fewer is refused')
assert(!sectionCountAccepted(121, 100), 'more than twenty percent more is refused')

assert(!sectionNeedsEmbed({ sha: belief.content_sha, count: belief.chunks.length }, belief), 'an unchanged section is not embedded')
assert(sectionNeedsEmbed(undefined, belief), 'a section with no chunks is embedded')
assert(sectionNeedsEmbed({ sha: 'other', count: belief.chunks.length }, belief), 'a changed section is embedded')
assert(sectionNeedsEmbed({ sha: entry.content_sha, count: 1 }, { ...entry, chunks: [] }), 'stored chunks are cleared when the section has none')

async function overLongSection() {
  const fitted = await fitSectionBlocks(
  [
    {
      id: '4#4.3.6',
      doc_slug: '4',
      doc_label: 'Chapter 4',
      doc_title: belief.doc_title,
      kind: 'chapter',
      section: '4.3.6',
      heading: belief.heading,
      anchor: '4.3.6',
      body: 'x'.repeat(500)
    }
  ],
  120,
  async () => ['first chunk', 'second chunk']
)
assert(fitted.sectionIds.length === 1, 'an over-long section still contributes')
assert(fitted.blocks[0].includes('first chunk'), 'the best chunk is kept')
assert(!fitted.blocks[0].includes('x'.repeat(500)), 'the whole body is not sent when it does not fit')
  assert(fitted.blocks[0].startsWith(sectionLink(belief)), 'the chunk sits under the section link')
}

overLongSection()
  .then(() => console.log('section index tests passed'))
  .catch(error => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  })
