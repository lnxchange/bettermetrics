import { GoogleGenAI } from '@google/genai'

import { GenerateInput, GenerateResult, LlmError, StreamHandlers, classifyStatus } from '@/lib/llm/types'

function chunkText(chunk: { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] }) {
  const parts = chunk.candidates?.[0]?.content?.parts ?? []
  let text = ''
  for (const part of parts) {
    if (part.thought) continue
    if (typeof part.text === 'string') text += part.text
  }
  return text
}

export async function generateGoogle(input: GenerateInput, handlers: StreamHandlers): Promise<GenerateResult> {
  const ai = new GoogleGenAI({ apiKey: input.apiKey })
  const systemInstruction = [input.systemPrompt, input.treatiseContext.trim(), input.modeInstructions.trim()]
    .filter(Boolean)
    .join('\n\n')
  try {
    const stream = await ai.models.generateContentStream({
      model: input.model,
      contents: input.messages.map(message => ({
        role: message.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: message.content }]
      })),
      config: {
        systemInstruction,
        maxOutputTokens: input.maxTokens
      }
    })
    let text = ''
    let inputTokens = 0
    let outputTokens = 0
    let cachedTokens = 0
    for await (const chunk of stream) {
      const delta = chunkText(chunk)
      if (delta) {
        text += delta
        handlers.onText(delta)
      }
      const usage = chunk.usageMetadata
      if (usage) {
        if (usage.promptTokenCount != null) inputTokens = usage.promptTokenCount
        if (usage.candidatesTokenCount != null) outputTokens = usage.candidatesTokenCount
        if (usage.cachedContentTokenCount != null) cachedTokens = usage.cachedContentTokenCount
      }
    }
    if (!text) throw new LlmError('unavailable')
    return { text, inputTokens, outputTokens, cachedTokens }
  } catch (error) {
    if (error instanceof LlmError) throw error
    const status = typeof error === 'object' && error && 'status' in error && typeof error.status === 'number' ? error.status : 502
    const detail = error instanceof Error ? error.message : ''
    throw new LlmError(classifyStatus(status, detail))
  }
}
