import { type Message } from 'ai'

import { Separator } from '@/components/ui/separator'
import { ChatMessage } from '@/components/chat-message'
import { CorpusIndex, TreatiseSectionTarget } from '@/lib/treatise-citations'

export interface ChatList {
  messages: Message[]
  streaming?: boolean
  onOpenSection?: (target: TreatiseSectionTarget) => void
  targets?: {
    index: CorpusIndex
    redirects: Record<string, { slug: string; section: string | null }>
  } | null
}

export function ChatList({
  messages,
  streaming = false,
  onOpenSection,
  targets
}: ChatList) {
  if (!messages.length) {
    return null
  }

  return (
    <div className="overflow-anchor-none [&_*]:overflow-anchor-none relative mx-auto max-w-2xl px-4">
      {messages.map((message, index) => (
        <div key={index} className="chat-message scroll-mt-24">
          <ChatMessage
            message={message}
            streaming={streaming && index === messages.length - 1}
            onOpenSection={onOpenSection}
            targets={targets}
          />
          {index < messages.length - 1 && (
            <Separator className="my-4 md:my-8" />
          )}
        </div>
      ))}
    </div>
  )
}
