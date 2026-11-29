import { LlmError, LlmFailure, StreamHandlers, readerMessage } from '@/lib/llm/types'
import { GenerateResult } from '@/lib/llm/types'

export const CUT_OFF = '\n\n_The answer was cut off. Please ask again._'

export type ReplyFinish =
  | { outcome: 'answered'; result: GenerateResult; text: string }
  | { outcome: 'refused'; code: LlmFailure; text: string }

/**
 * Starts the provider stream and returns a response only after the first
 * text delta or the first failure. A failure before any text is the JSON
 * 502 the chat page already shows. A failure after text is appended to the
 * body, because the status has already been sent.
 */
export async function streamGeneratedReply(options: {
  run: (handlers: StreamHandlers) => Promise<GenerateResult>
  onEarlyFailure?: (code: LlmFailure) => Promise<void>
  onFinish: (finish: ReplyFinish) => Promise<void>
  headers?: HeadersInit
}): Promise<Response> {
  const encoder = new TextEncoder()
  let buffer = ''
  let sawText = false
  let release = () => {}
  const opened = new Promise<void>(resolve => {
    release = resolve
  })
  const pending: string[] = []
  let controller: ReadableStreamDefaultController<Uint8Array> | null = null

  const push = (delta: string) => {
    if (!delta) return
    buffer += delta
    if (!sawText) {
      sawText = true
      release()
    }
    if (controller) controller.enqueue(encoder.encode(delta))
    else pending.push(delta)
  }

  const task = options.run({ onText: push }).then(
    result => {
      if (!sawText) release()
      return { ok: true as const, result }
    },
    (error: unknown) => {
      if (!sawText) release()
      return { ok: false as const, error }
    }
  )

  await opened
  const early = sawText ? null : await task
  if (early) {
    const code = !early.ok && early.error instanceof LlmError ? early.error.code : 'unavailable'
    if (options.onEarlyFailure) await options.onEarlyFailure(code)
    return new Response(
      JSON.stringify({ error: 'provider_error', message: readerMessage(code) }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    )
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      controller = ctrl
      for (const delta of pending) ctrl.enqueue(encoder.encode(delta))
      pending.length = 0
      const settled = await task
      if (settled.ok) {
        await options.onFinish({ outcome: 'answered', result: settled.result, text: buffer })
      } else {
        const code = settled.error instanceof LlmError ? settled.error.code : 'unavailable'
        buffer += CUT_OFF
        ctrl.enqueue(encoder.encode(CUT_OFF))
        await options.onFinish({ outcome: 'refused', code, text: buffer })
      }
      ctrl.close()
    }
  })

  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'text/plain; charset=utf-8')
  headers.set('Cache-Control', 'no-cache, no-transform')
  return new Response(stream, { headers })
}
