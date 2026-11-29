'use client'

import { Component, useMemo, type ReactNode } from 'react'
import { Message } from 'ai'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

import { cn } from '@/lib/utils'
import { CodeBlock } from '@/components/ui/codeblock'
import { Mermaid } from '@/components/ui/mermaid'
import { MemoizedReactMarkdown } from '@/components/markdown'
import { IconPerplexity, IconUser } from '@/components/ui/icons'
import { ChatMessageActions } from '@/components/chat-message-actions'
import { useGlossaryTerms } from '@/components/glossary-lookup'
import { rehypeGlossary } from '@/lib/glossary-rehype'
import { linkTestingPage } from '@/lib/site-links'
import {
  CorpusIndex,
  linkifyTreatiseMarkdown,
  treatiseSectionTarget,
  TreatiseSectionTarget
} from '@/lib/treatise-citations'

export interface ChatMessageProps {
  message: Message
  streaming?: boolean
  onOpenSection?: (target: TreatiseSectionTarget) => void
  targets?: {
    index: CorpusIndex
    redirects: Record<string, { slug: string; section: string | null }>
  } | null
}

/**
 * A thrown markdown, diagram, or math render used to reach the route error
 * page and replace the whole chat. The answer is still on screen as text.
 */
class ChatAnswerBoundary extends Component<
  { text: string; streaming: boolean; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidUpdate(previous: { text: string; streaming: boolean }) {
    if (!this.state.failed) return
    const finished = previous.streaming && !this.props.streaming
    const revised = !this.props.streaming && previous.text !== this.props.text
    if (finished || revised) this.setState({ failed: false })
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="whitespace-pre-wrap break-words">{this.props.text}</div>
      )
    }
    return this.props.children
  }
}

export function ChatMessage({
  message,
  streaming = false,
  onOpenSection,
  targets,
  ...props
}: ChatMessageProps) {
  const terms = useGlossaryTerms()
  const glossary = useMemo(() => rehypeGlossary(terms), [terms])
  const content =
    message.role === 'assistant'
      ? linkTestingPage(
          linkifyTreatiseMarkdown(
            message.content.replace(/\*\[Treatise,\s*([^\]]+)\]\*/g, '$1'),
            targets
              ? { index: targets.index, history: targets.redirects }
              : { pending: true }
          )
        )
      : message.content
  return (
    <div
      className={cn('group relative mb-4 flex items-start md:-ml-12')}
      {...props}
    >
      <div
        className={cn(
          'flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-md border shadow',
          message.role === 'user'
            ? 'bg-background'
            : 'bg-primary text-primary-foreground'
        )}
      >
        {message.role === 'user' ? <IconUser /> : <IconPerplexity />}
      </div>
      <div className="ml-4 min-w-0 flex-1 space-y-2 overflow-x-auto px-1">
        <ChatAnswerBoundary text={content} streaming={streaming}>
          <MemoizedReactMarkdown
            key={`${terms?.length ? 'glossary' : 'plain'}-${
              streaming ? 'live' : 'done'
            }`}
            className="prose break-words dark:prose-invert prose-p:leading-relaxed prose-pre:p-0"
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[glossary, rehypeKatex]}
            components={{
              p({ children }) {
                return <p className="mb-2 last:mb-0">{children}</p>
              },
              a({ href, children, ...props }) {
                const section = href ? treatiseSectionTarget(href) : null
                if (section && onOpenSection) {
                  return (
                    <a
                      href={href}
                      className="text-blue-600 hover:underline dark:text-blue-400"
                      onClick={event => {
                        event.preventDefault()
                        onOpenSection(section)
                      }}
                    >
                      {children}
                    </a>
                  )
                }

                // Style citation links as buttons
                // Citations are typically [1], [2], etc.
                const isCitation = /^\[\d+\]$/.test(children?.toString() || '')

                if (isCitation) {
                  return (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center min-w-[32px] h-7 mx-1 px-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-md no-underline transition-colors shadow-sm active:scale-95 transform"
                      {...props}
                    >
                      {children}
                    </a>
                  )
                }

                const sitePage = Boolean(
                  href && href.startsWith('/') && !href.startsWith('//')
                )
                if (sitePage) {
                  return (
                    <a
                      href={href}
                      className="text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {children}
                    </a>
                  )
                }

                // Regular links
                return (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 dark:text-blue-400 hover:underline"
                    {...props}
                  >
                    {children}
                  </a>
                )
              },
              code({ node, inline, className, children, ...props }) {
                const parts = Array.isArray(children)
                  ? [...children]
                  : children == null
                  ? []
                  : [children]
                const first = parts[0]
                if (typeof first === 'string' && first === '▍') {
                  return (
                    <span className="mt-1 animate-pulse cursor-default">▍</span>
                  )
                }
                if (typeof first === 'string')
                  parts[0] = first.replace('`▍`', '▍')

                const match = /language-(\w+)/.exec(className || '')
                const language = match && match[1]
                const value = parts
                  .map(part => (typeof part === 'string' ? part : ''))
                  .join('')
                  .replace(/\n$/, '')

                if (inline) {
                  return (
                    <code className={className} {...props}>
                      {parts}
                    </code>
                  )
                }

                // A fence is still growing while the reply streams. Rendering it
                // then asks mermaid to rewrite the document on every token.
                if (language === 'mermaid' && !streaming) {
                  return <Mermaid key={`mermaid-${message.id}`} chart={value} />
                }

                return (
                  <CodeBlock
                    key={`codeblock-${message.id}-${language || 'text'}`}
                    language={language === 'mermaid' ? '' : language || ''}
                    value={value}
                    {...props}
                  />
                )
              }
            }}
          >
            {content}
          </MemoizedReactMarkdown>
        </ChatAnswerBoundary>
        <ChatMessageActions message={message} />
      </div>
    </div>
  )
}
