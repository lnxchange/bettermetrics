import { memo } from 'react'
import ReactMarkdown, { Options } from 'react-markdown'

type MarkdownProps = Options & {
  /**
   * Redraw when this changes, without remounting the tree. A React key
   * would blank the answer and paint it again.
   */
  redraw?: string
}

export const MemoizedReactMarkdown = memo(
  function MarkdownView({ redraw: _redraw, ...options }: MarkdownProps) {
    return <ReactMarkdown {...options} />
  },
  (prevProps, nextProps) =>
    prevProps.children === nextProps.children &&
    prevProps.className === nextProps.className &&
    prevProps.redraw === nextProps.redraw
)
