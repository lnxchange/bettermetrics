import { ChatProvider } from '@/lib/chat-provider-ids'
import { generateAnthropic } from '@/lib/llm/anthropic'
import { generateGoogle } from '@/lib/llm/google'
import { generateOpenAI } from '@/lib/llm/openai'
import { generateOpenRouter } from '@/lib/llm/openrouter'
import { GenerateInput, GenerateResult, StreamHandlers } from '@/lib/llm/types'

const noop: StreamHandlers = { onText() {} }

export async function generateStream(
  provider: ChatProvider,
  input: GenerateInput,
  handlers: StreamHandlers
): Promise<GenerateResult> {
  switch (provider) {
    case 'anthropic':
      return generateAnthropic(input, handlers)
    case 'openai':
      return generateOpenAI(input, handlers)
    case 'google':
      return generateGoogle(input, handlers)
    case 'openrouter':
      return generateOpenRouter(input, handlers)
  }
}

export async function generate(provider: ChatProvider, input: GenerateInput): Promise<GenerateResult> {
  return generateStream(provider, input, noop)
}

export { LlmError, readerMessage } from '@/lib/llm/types'
export type { GenerateInput, GenerateResult, StreamHandlers } from '@/lib/llm/types'
