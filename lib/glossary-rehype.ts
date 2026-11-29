import { GlossaryMarkup } from '@/lib/glossary-markup'
import { GlossaryMatcher, type GlossaryTermRef } from '@/lib/glossary-terms'

const SKIP_TAGS = new Set([
  'a',
  'button',
  'code',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'math',
  'pre',
  'script',
  'style'
])

interface TextNode {
  type: 'text'
  value: string
}

interface ElementNode {
  type: 'element'
  tagName: string
  properties?: {
    className?: string | Array<string | number>
    dataGlossary?: string
  }
  children?: ContentNode[]
}

type ContentNode = TextNode | ElementNode | { type: string }

interface ParentNode {
  children?: ContentNode[]
}

/**
 * Glossary underlines as real markdown nodes.
 *
 * The chat used to wrap terms by replacing text nodes React had already
 * rendered. The next streamed token then updated a node that was no longer
 * in the tree, and the page error boundary replaced the chat. This plugin
 * emits the same spans while the tree is built, so React owns them.
 */
export function rehypeGlossary(
  terms: readonly GlossaryTermRef[] | null | undefined
) {
  const matcher = GlossaryMatcher.compile(terms ? [...terms] : [])
  return function attachGlossary() {
    return function transformGlossary(tree: ParentNode) {
      if (!matcher) return
      mark(tree, matcher, false)
    }
  }
}

function mark(node: ParentNode, matcher: GlossaryMatcher, skip: boolean) {
  const children = node.children
  if (!children) return
  for (let index = 0; index < children.length; index++) {
    const child = children[index]
    if (child.type === 'text') {
      if (skip) continue
      const text = child as TextNode
      const spans = matcher.spans(text.value)
      if (!spans.length) continue
      const next: ContentNode[] = []
      let last = 0
      for (const span of spans) {
        if (span.start > last) {
          next.push({ type: 'text', value: text.value.slice(last, span.start) })
        }
        next.push({
          type: 'element',
          tagName: 'span',
          properties: {
            dataGlossary: span.slug,
            className: GlossaryMarkup.markClass.split(' ')
          },
          children: [{ type: 'text', value: span.text }]
        })
        last = span.end
      }
      if (last < text.value.length) {
        next.push({ type: 'text', value: text.value.slice(last) })
      }
      children.splice(index, 1, ...next)
      index += next.length - 1
      continue
    }
    if (child.type !== 'element') continue
    const element = child as ElementNode
    const names = classNames(element.properties?.className)
    const math = names.some(
      name =>
        name === 'math-inline' ||
        name === 'math-display' ||
        name.startsWith('katex')
    )
    const childSkip =
      skip ||
      SKIP_TAGS.has(element.tagName) ||
      math ||
      Boolean(element.properties?.dataGlossary)
    mark(element, matcher, childSkip)
  }
}

function classNames(value: unknown) {
  if (typeof value === 'string') return value.split(/\s+/).filter(Boolean)
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string')
}
