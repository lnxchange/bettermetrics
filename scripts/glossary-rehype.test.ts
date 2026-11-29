import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

import { rehypeGlossary } from '../lib/glossary-rehype'

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message)
}

const terms = [
  { term: 'Thinker', slug: 'thinker' },
  { term: 'Reference Set', slug: 'reference-set' }
]

const Markdown = ReactMarkdown as unknown as (props: {
  children: string
  remarkPlugins?: unknown[]
  rehypePlugins?: unknown[]
}) => ReactElement

function render(markdown: string) {
  return renderToStaticMarkup(
    createElement(Markdown, {
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeGlossary(terms), rehypeKatex],
      children: markdown
    })
  )
}

const prose = render('Thinker opens a Reference Set.')
assert(prose.includes('data-glossary="thinker"'), 'prose term is a React span')
assert(
  prose.includes('data-glossary="reference-set"'),
  'multi-word term is a React span'
)
assert(prose.includes('>Thinker<'), 'the visible word is unchanged')

const skipped = render(
  [
    '## Thinker',
    '',
    'Thinker in prose.',
    '',
    '`Thinker`',
    '',
    '[Thinker](/glossary/thinker)'
  ].join('\n')
)
assert(
  skipped.split('data-glossary="thinker"').length - 1 === 1,
  'heading, code, and link stay plain'
)

const math = render('$w_A$ and then Thinker.')
assert(
  math.includes('data-glossary="thinker"'),
  'a term after math is still marked'
)
assert(
  math.includes('annotation encoding="application/x-tex">w_A</annotation>'),
  'the formula is unchanged'
)
assert(
  math.indexOf('katex') < math.indexOf('data-glossary="thinker"'),
  'the formula is not wrapped as a term'
)

for (const partial of [
  'Ref',
  'Reference ',
  'Reference Set reset keeps Thinker'
]) {
  const html = render(partial)
  assert(
    !html.includes('undefined'),
    `partial markdown stays renderable: ${partial}`
  )
}

const plain = renderToStaticMarkup(
  createElement(Markdown, {
    rehypePlugins: [rehypeGlossary([])],
    children: 'Thinker stays plain.'
  })
)
assert(!plain.includes('data-glossary'), 'no terms means no spans')

console.log('glossary rehype ok')
