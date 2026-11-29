import { LlmError } from '../lib/llm/types'
import { CUT_OFF, streamGeneratedReply } from '../lib/chat-reply'

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message)
}

async function threeDeltas() {
  let saves = 0
  let saved = ''
  const response = await streamGeneratedReply({
    async run(handlers) {
      handlers.onText('The Belief Register ')
      handlers.onText('stores the Thinker')
      handlers.onText("'s posteriors.")
      return {
        text: "The Belief Register stores the Thinker's posteriors.",
        inputTokens: 120,
        outputTokens: 9,
        cachedTokens: 80
      }
    },
    async onFinish(finish) {
      saves += 1
      assert(finish.outcome === 'answered', 'a finished stream is an answer')
      if (finish.outcome === 'answered') {
        saved = finish.text
        assert(finish.result.inputTokens === 120, 'input tokens are the provider count')
        assert(finish.result.outputTokens === 9, 'output tokens are the provider count')
        assert(finish.result.cachedTokens === 80, 'cached tokens are the provider count')
      }
    }
  })
  const body = await response.text()
  assert(body === "The Belief Register stores the Thinker's posteriors.", 'the body is the three deltas joined')
  assert(saved === body, 'the saved reply is the body')
  assert(saves === 1, 'the chat is saved once')
  assert(response.status === 200, 'a started answer is 200')
  assert(
    response.headers.get('content-type') === 'text/plain; charset=utf-8',
    'the body is plain text'
  )
  assert(
    response.headers.get('cache-control') === 'no-cache, no-transform',
    'proxies are told not to buffer'
  )
}

async function failureBeforeText() {
  let saves = 0
  let early = ''
  const response = await streamGeneratedReply({
    async run() {
      throw new LlmError('quota')
    },
    async onEarlyFailure(code) {
      early = code
    },
    async onFinish() {
      saves += 1
    }
  })
  const body = await response.json()
  assert(response.status === 502, 'a failure before text stays a 502')
  assert(body.error === 'provider_error', 'the error code is unchanged')
  assert(typeof body.message === 'string' && body.message.length > 0, 'the reader message is present')
  assert(early === 'quota', 'usage can record the provider code')
  assert(saves === 0, 'nothing is saved when no text was sent')
}

async function failureAfterText() {
  let saves = 0
  let outcome = ''
  const response = await streamGeneratedReply({
    async run(handlers) {
      handlers.onText('Partial answer')
      throw new LlmError('unavailable')
    },
    async onFinish(finish) {
      saves += 1
      outcome = finish.outcome === 'refused' ? finish.code : finish.outcome
    }
  })
  const body = await response.text()
  assert(response.status === 200, 'the status cannot change after the first word')
  assert(body === `Partial answer${CUT_OFF}`, 'the cutoff line is appended')
  assert(outcome === 'unavailable', 'the usage outcome keeps the provider code')
  assert(saves === 1, 'the cutoff is recorded once')
}

async function main() {
  await threeDeltas()
  await failureBeforeText()
  await failureAfterText()
  console.log('chat stream tests passed')
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
