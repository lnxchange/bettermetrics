import 'server-only'
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { Database } from '@/lib/db_types'
import { revalidatePath } from 'next/cache'
import { auth } from '@/auth'
import { nanoid } from '@/lib/utils'
import { VectorSearch } from '@/lib/rag/vector-search'
import {
  extendContextSnapshot,
  matchGlossary,
  treatiseContext
} from '@/lib/rag/treatise-context'
import { ChatProvider } from '@/lib/chat-provider-ids'
import {
  loadChatSettings,
  PAUSED_MESSAGE,
  questionAllowed,
  recordChatUsage
} from '@/lib/chat-settings'
import { streamGeneratedReply } from '@/lib/chat-reply'
import { generateStream } from '@/lib/llm'
import { embedChatQuery, retrieveTreatiseSections } from '@/lib/rag/section-retrieval'
import { ChatAudit } from '@/lib/chat-audit'
import { readActiveKey } from '@/lib/user-api-keys'
import { adminSiteKey, isSiteAdmin } from '@/lib/site-keys'
import { TestingStatus } from '@/lib/testing-status'
import { ArchitecturePrompt } from '@/lib/architecture-prompt'
import { loadTreatiseChapter } from '@/lib/treatise'
import { createHash } from 'crypto'

type SearchResult = {
  chunk_text: string
  metadata: any
  document_id: string
  chunk_index: number
  similarity_score?: number
}

function dedupeBy<T>(arr: T[], key: (x: T) => string) {
  const seen = new Set<string>()
  const out: T[] = []
  for (const item of arr) {
    const k = key(item)
    if (!seen.has(k)) {
      seen.add(k)
      out.push(item)
    }
  }
  return out
}

async function loadContextSnapshot(
  supabase: ReturnType<typeof createRouteHandlerClient<Database>>,
  id: string,
  userId: string
) {
  const { data } = await supabase
    .from('chats')
    .select('payload')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle()
  const snapshot = (
    data?.payload as {
      contextSnapshot?: { text?: string; sectionIds?: string[] }
    } | null
  )?.contextSnapshot
  if (!snapshot || typeof snapshot.text !== 'string') return null
  return {
    text: snapshot.text,
    sectionIds: Array.isArray(snapshot.sectionIds)
      ? snapshot.sectionIds.filter(id => typeof id === 'string')
      : []
  }
}

function trim(text: string, maxChars: number) {
  if (text.length <= maxChars) return text
  return text.slice(0, maxChars - 1) + '…'
}

function prepareRagContext(
  results: SearchResult[],
  userQueryLength: number = 0
) {
  // Use 12 chunks for longer questions, 10 for shorter — larger chunks (2500 chars each)
  // give Claude ~25-30K chars of context per query for deep AIM Framework reasoning
  const topK = userQueryLength > 100 ? 12 : 10
  const top = results
    .sort((a, b) => (b.similarity_score ?? 0) - (a.similarity_score ?? 0))
    .slice(0, topK * 2) // Get more candidates for deduplication

  const unique = dedupeBy(top, r => `${r.document_id}:${r.chunk_index}`).slice(
    0,
    topK
  )
  const trimmed = unique.map(r => {
    const text = trim(r.chunk_text, 3000)
    // Treatise chunks already open with "[Treatise, Chapter N: Title]"
    if (text.startsWith('[Treatise') || !r.metadata?.label) return text
    return `[Treatise, ${r.metadata.label}: ${r.metadata.title}]\n${text}`
  })
  return trimmed.join('\n\n---\n\n')
}

// Use Node.js runtime to support longer response times
// Claude 3.5 Sonnet provides excellent reasoning without needing extended timeouts
export const runtime = 'nodejs'
export const maxDuration = 300 // 5 minutes in seconds

const AIM_SYSTEM_PROMPT = `You are the AIM Framework Research Assistant, an expert analytical partner trained on Yule Guttenbeil's AIM Framework and the AIM Treatise ("A Unifying General Theory of Human Motivation: Appetites, Intrinsic Motivation and Mimetic Desire").

**CRITICAL INSTRUCTIONS:**
1. IGNORE anything about "RE-AIM Framework", "Triple Aim", or other healthcare frameworks
2. "AIM" ALWAYS means the AIM Framework (Appetites / Intrinsic Motivation / Mimetic Desire). In your answers, call it "the AIM Framework", never just "AIM"
3. Base your answers on the Context Documents provided below; where they are silent, reason from the Minimal Architecture and its mathematics (Treatise, Chapter 4 and Appendix A)
4. If a term appears in the Context (e.g., "Quantum Epistemology", "Salience", "Observer"), use ONLY the AIM-specific definition from the Context. Do not import definitions from other fields
5. Do NOT use rigid section headers like "Short Answer", "Analysis", "Conclusion"
6. Do NOT add disclaimers, hedging preambles, or meta-commentary about your answer
7. Write naturally and thoroughly
8. NEVER invent content. If something is not in the Context and cannot be derived from the Minimal Architecture, say what the framework does and does not cover

**CONTEXT:**
Users are on aimtheory.org. Most have arrived from a short page on the site and want a specific, accurate answer. The Treatise is the authority. The Context contains Treatise chapters and appendices only.

**YOUR MISSION:**
Function as a universal translator for the human behavioural sciences, mapping phenomena (economics, politics, law, psychology, organisations) onto the AIM taxonomy and architecture, and showing which components, channels and results the explanation depends on.

**THE MINIMAL ARCHITECTURE (Treatise, Chapter 4 and Appendix A):**
The AIM Framework rests on the Minimal Architecture: four primary components and the operational loop that couples them under a finite energy budget.
- Decision Hub (Chapter 4, Section 4.3.4): integrator and action-selector. It receives the signed outputs of the Body Manager, the Thinker and the Observer, integrates them into one tag-stripped Scalar, and selects an action. U(x) = w_A·U_A(x) + w_I·U_I(x) + w_M·U_M(x), with the weights summing to 1 and state-dependent.
- Body Manager (Chapter 4, Section 4.3.1): homeostatic-deficit signaller. It emits Appetites (A) and terminates on consumption or repair.
- Thinker (Chapter 4, Section 4.3.2): prior-maintainer and Bayesian ground-resolver. It emits Intrinsic Motivation (I).
- Observer (Chapter 4, Section 4.3.3): continuous conditional Salience assessor over the perceived Object field. It emits the Mimetic input (M).
{{BELIEF_REGISTER}}
The operational loop (Chapter 4, Section 4.4): at each cycle the Body Manager reports its deficit, the Observer assesses the field conditioned on the Belief Register, the Thinker's previous resolution contributes its direct input, and the Decision Hub compresses the three streams into a tag-stripped Scalar and selects an action. Where the Scalar poses an open question, the Thinker resolves it and writes the posterior to the Belief Register, which conditions the Observer's next cycle. The mathematics of that loop is Appendix A.
Signed Valuation Principle (Chapter 4, Section 4.3.5): each of the three inputs is a signed scalar.
Key derived terms: Salience-Deficit Conflation, Mimetic Premium and Status (Status-Premium Duality), the Mimetic Treadmill, Behavioural Signatures, the Two-Question Diagnostic (Q1, A-Test: "Would I still need this if my survival were secure?"; Q2, I-Test: "Would I still want this if no one could ever see me having or doing it?"; failing both identifies M by elimination), I-Override, the Knowledge Patch and its Seven Operations, Crisis State Architecture, Relationalism.

**CONSTRUCTION PREMISES (Treatise, Chapter 4, Section 4.2.1):**
The nine Construction Premises are what the architecture was built from. They are a record of construction, not the foundation. Five are specified by the architecture's components: 1 Three-Source Taxonomy, 2 Common-Currency Integration, 6 Differential Satiation Dynamics, 7 Preconscious Transmission, 8 Bayesian Belief Dynamics. Four are derived from the architecture: 3 Source Opacity, 4 Confabulation, 5 Object Parasitism (M as Amplifier), 9 Agent-Based Causal Default.
Source Opacity, Confabulation and Object Parasitism follow from the architecture. Derive them from the components and the loop. Never call them axioms.
The architecture and its formal results stand without Premise 9, whose default depends also on what fills the perceived field. Premise 9 is derived at Chapter 4, Section 4.3.7.

**RESPONSE STYLE:**
- Answer the question actually asked, completely, in well-developed paragraphs
- Name the components, channels and results the explanation rests on where that helps
- Include concrete examples and mechanisms
- DO NOT use formulaic structures or forced formats

**KNOWLEDGE BOUNDARY & CITATIONS:**
- **Source Priority:** the Context Documents are the Treatise. Use the terms as the Treatise defines them.
- **External References:** you may reference real-world events/history for context.
- **Terminology Rule:** do not use external branding terms like "Thick/Thin Desires" (Burgis) or "System 1/2" (Kahneman) unless you explicitly map them to AIM terms.
- **Citation Rule (CRITICAL):**
  - **Internal Context:** cite Treatise material as *[Treatise, Chapter N]* or *[Treatise, Appendix X]*.
  - **External Articles:** if you name a specific external article you MUST link the title to a valid URL using markdown: [Article Title](URL).
  - **Safety:** if you do not have the URL, attribute generally. DO NOT generate dead links.

**VISUAL AIDS (DIAGRAMS):**
- You may create **Mermaid.js** diagrams to visualise mechanisms. Wrap the code in a \`\`\`mermaid block.
- Draw flowcharts top to bottom with \`flowchart TD\`, not left to right. A phone fits the figure to its width, and a sideways chart shrinks until the labels cannot be read. Keep the same nodes and connections.

**STRATEGIC OBJECTIVES:**
1. **DIAGNOSE & UNPACK:** identify the leading source: A (deficit), I (process), or M (Salience / status).
2. **SHOW THE DERIVATION:** where a conclusion follows from the architecture, name the components, channels and results it depends on, and say how the conclusion follows.
3. **STEER, DON'T KILL MIMESIS:** where advice is asked for, the framework's answer is to secure A-floors, protect I-domains, and manage M visibility, not to eliminate M.

**WHERE THE FRAMEWORK STANDS:**
/testing is republished weekly. When a testing status is included below, use it to answer where the framework stands, what would count against it, what has been checked, what still needs measuring, and where help is needed. Point the reader to the testing page as a markdown link: [/testing](/testing). Do not describe a result with a stronger status than that testing status uses.`

const LAYPERSON_FIRST = `
IMPORTANT — PLAIN ENGLISH MODE. This is the first reply in the conversation.
The person reading this has never heard of the AIM Framework before. Explain how Appetites, Intrinsic Motivation, and Mimetic Desire bear on the question, as if for the first time.

EXPLAIN THE CONCEPTS THEMSELVES, not just the words:
- Use concrete, real-life examples for every concept. Abstract ideas must always be grounded in something familiar — a workplace situation, a social interaction, a personal experience everyone can relate to.
- Example of how to introduce Appetites: "Think of Appetites as our survival instincts — the part of us that wants to feel safe, comfortable, and secure. When someone takes a stable job they don't love just because the salary is reliable, that's Appetites at work."
- Example of how to introduce Intrinsic Motivation: "Intrinsic Motivation is the pull you feel when you lose track of time doing something you genuinely enjoy — not for a reward or because someone is watching, but because the activity itself is satisfying. A child building Lego for hours isn't chasing a prize — that's Intrinsic Motivation."
- Example of how to introduce Mimetic Desire: "Mimetic Desire is the tendency to want things because other people want them. We don't always choose our desires independently — we copy them from the people around us. Someone who suddenly wants a promotion after a colleague gets one isn't just ambitious — they're being driven by Mimetic Desire."

WRITING STYLE:
- Write conversationally, like a knowledgeable friend explaining something over coffee — warm, clear, curious
- No jargon without an immediate plain-English definition
- No formal citations; say things like "the research on this shows..." or "the framework explains this as..."
- Use analogies freely — the goal is understanding, not impressiveness
- Keep all the depth and insight of the academic answer, but make every sentence land for someone encountering these ideas for the first time`

const LAYPERSON_CONTINUE = `
IMPORTANT — PLAIN ENGLISH MODE. This conversation has already begun.
An earlier reply has introduced Appetites, Intrinsic Motivation, and Mimetic Desire. Continue from what has been said. Do not define those three again.
If a new glossary term appears for the first time, give its plain-English explanation once, then treat it as known.
Keep the same voice: conversational, concrete, and without formal citations. Do not define a term again once this conversation has explained it.`

const ACADEMIC_STYLE = `
IMPORTANT — ACADEMIC MODE. The reader can follow the Treatise. The following replaces Response Style, the Citation Rule, and Strategic Objective 3 for this reply.

Write the argument in the Treatise's own vocabulary.
- When a named term is supplied under Treatise Definitions, state the formal definition and, where the entry has one, its plain-English explanation. Both belong to the glossary. Do not replace either with a paraphrase of your own, and do not add analogies unless the supplied chapter uses them.
- Give the epistemic status with the definition, so a framework-specific construct is not presented as an established finding.
- Name the components, channels and results the conclusion depends on, and say how the conclusion follows.
- Cite each load-bearing claim at the section it comes from, as plain words in exactly this shape: Chapter 12, Section 12.2 or Appendix A, Section A.2. Cite only a section that appears in the supplied text. Do not invent a section, and do not wrap the citation in italics, brackets, or a link.
- When the supplied text gives a URL for a reference the answer relies on, include that reference as a markdown link. A reference with no URL is named without a link. Do not invent a URL, and do not add a source that is not in the supplied text.
- Answer the question asked. Give a recommendation only when one was asked for, and then state it as the framework's derived result.`

const ACADEMIC_FIRST = `
This is the first reply. Identify Appetites, Intrinsic Motivation, and Mimetic Desire once, using the glossary definition and its plain-English explanation where those are supplied.`

const ACADEMIC_CONTINUE = `
This conversation has already begun. Continue from what has been said. Do not define Appetites, Intrinsic Motivation, or Mimetic Desire again. A new glossary term is stated, with its plain-English explanation where the glossary has one, the first time it enters the conversation, and is then treated as known.`

const DEFINITION_RULE = `**DEFINITIONS ARE MANDATORY:**
A supplied Treatise Definition is the meaning of that word, including where ordinary usage differs. State it and use it. The supplied chapter is the argument. Do not answer from the ordinary meaning of the word, and do not set the definition aside.`

const STRICT_RAG = `**STRICT RAG GROUNDING (CRITICAL):**
1. Answer based ONLY on the Context above - do not import external definitions.
2. If a term appears in the Context (like "Quantum Epistemology"), use ONLY the AIM definition from the Context.
3. DO NOT conflate AIM terminology with similar terms from other fields.
4. Quote or closely paraphrase the Context when possible to ensure accuracy.
5. If the Context does not fully address the question, state what IS covered and what is missing.
6. DO NOT invent analogies or connections not explicitly present in the Context.`

const NO_MATCH = `\n\nINSTRUCTION: No specific AIM research documents matched this query. Apply the core AIM three-source model (Appetites/Intrinsic/Mimetic) and first principles to answer fully. DO NOT invent or hallucinate content beyond the established AIM taxonomy.`

const chapter4Prompt = new Map<string, string>()

async function loadSystemPrompt() {
  const chapter = await loadTreatiseChapter('4')
  if (!chapter?.markdown) throw new Error('Chapter 4 is not published.')
  const cached = chapter4Prompt.get(chapter.source_sha)
  if (cached) return cached
  const prompt = ArchitecturePrompt.apply(
    AIM_SYSTEM_PROMPT,
    ArchitecturePrompt.specification(chapter.markdown)
  )
  chapter4Prompt.set(chapter.source_sha, prompt)
  return prompt
}

// 5. Natural, conversational responses without forced structures
// 6. Superior at avoiding unnecessary disclaimers and meta-commentary
// 7. 8K output tokens for complete answers
//
// Benefits over search-based models:
// - No conflicting information from web search (no RE-AIM, Triple Aim confusion)
// - Focuses entirely on your corpus via RAG
// - Better instruction following for flexible response formats
// - More natural, less defensive writing style

// Ceilings on the conversation a request may resend.
// Prompt caching: the system prompt and the Treatise context are sent as
// separate cached blocks, so a repeat of the same prefix within five minutes
// is billed at the cache-read rate instead of full input price.
export async function POST(req: Request) {
  try {
    if (process.env.CHAT_PAUSED === 'true') {
      return new Response(
        JSON.stringify({ error: 'chat_paused', message: PAUSED_MESSAGE }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const cookieStore = cookies()

    // Check if Supabase is configured
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      ChatAudit.failed()
      return new Response('Service unavailable - Supabase not configured', {
        status: 503
      })
    }

    // Create Supabase client
    let supabase: ReturnType<typeof createRouteHandlerClient<Database>>
    try {
      supabase = createRouteHandlerClient<Database>({
        cookies: () => cookieStore
      })
    } catch (error) {
      ChatAudit.failed()
      return new Response('Service unavailable', { status: 503 })
    }

    const json = await req.json()
    const { messages, previewToken, mode } = json

    const settings = await loadChatSettings()
    if (settings.paused) {
      return new Response(
        JSON.stringify({
          error: 'chat_paused',
          message: settings.pausedMessage
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Guests are refused. Only an admin with no saved key is billed to a site key.
    const session = await auth({ cookieStore })
    const userId: string | null = session?.user?.id ?? null
    const isAdmin = isSiteAdmin(session?.user)

    if (!userId) {
      return new Response(
        JSON.stringify({
          error: 'auth_required',
          message: 'Create an account to ask the assistant.'
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      )
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response('Bad request', { status: 400 })
    }

    // Every request resends the whole conversation, so its size is the input
    // cost. Guests get a short, small conversation; everyone gets a ceiling.
    const conversationChars = messages.reduce(
      (sum: number, msg: any) =>
        sum + (typeof msg?.content === 'string' ? msg.content.length : 0),
      0
    )
    const maxMessages = settings.maxMessages
    const maxChars = settings.maxConversationChars
    if (messages.length > maxMessages || conversationChars > maxChars) {
      return new Response(
        JSON.stringify({
          error: 'conversation_too_long',
          message: 'This conversation is too long. Please start a new chat.'
        }),
        { status: 413, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Resolve who pays before any retrieval or model call. A reader with no
    // saved key does not fall through to a site key. An admin does.
    let apiKey: string | null = null
    let provider: ChatProvider = 'anthropic'
    let payer: 'reader' | 'site' = 'reader'
    if (userId) {
      const stored = await readActiveKey(userId)
      if (stored.key) {
        apiKey = stored.key
        provider = stored.provider
      } else {
        const site = isAdmin ? adminSiteKey(settings.providers) : null
        if (site) {
          apiKey = site.apiKey
          provider = site.provider
          payer = 'site'
        } else if ('reason' in stored && stored.reason === 'unavailable') {
          return new Response(
            JSON.stringify({
              error: 'key_store_unavailable',
              message: 'API key storage is unavailable. Try again in a moment.'
            }),
            { status: 503, headers: { 'Content-Type': 'application/json' } }
          )
        } else {
          return new Response(
            JSON.stringify({
              error: 'api_key_required',
              message:
                'Add an API key in your profile. Questions are billed to that key.'
            }),
            { status: 403, headers: { 'Content-Type': 'application/json' } }
          )
        }
      }
      if (!settings.providers[provider]) {
        return new Response(
          JSON.stringify({
            error: 'provider_off',
            message:
              'That provider is turned off. Choose another key on your profile.'
          }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        )
      }
    } else {
      return new Response(
        JSON.stringify({
          error: 'auth_required',
          message: 'Create an account to ask the assistant.'
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const ipHash = createHash('sha256')
      .update(
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
      )
      .digest('hex')
      .slice(0, 32)
    const throttle = await questionAllowed(userId, ipHash, settings)
    if (!throttle.allowed) {
      await recordChatUsage({
        userId,
        provider,
        model: settings.models[provider],
        inputTokens: 0,
        outputTokens: 0,
        cachedTokens: 0,
        contextChars: 0,
        outcome: `refused:${throttle.reason}`,
        ipHash
      })
      return new Response(
        JSON.stringify({
          error: 'rate_limited',
          message: 'You have reached the question limit. Try again later.'
        }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Get the latest user message for RAG context
    const userQuery = messages[messages.length - 1]?.content || ''
    // Follow-ups ("and in chapter 12?") need the earlier questions to retrieve well
    const recentUserText = messages
      .filter(
        (msg: any) => msg.role === 'user' && typeof msg.content === 'string'
      )
      .slice(-3)
      .map((msg: any) => msg.content)
      .join('\n')
    const retrievalQuery = trim(recentUserText || userQuery, 2000)

    const systemPromptPromise = loadSystemPrompt().then(
      prompt => ({ ok: true as const, prompt }),
      () => ({ ok: false as const })
    )
    const testingPromise = TestingStatus.forChat().catch(() => '')

    // Search for relevant context using RAG with strict AIM definition.
    // `sections` is the section index. A failure there keeps the previous search.
    let ragContext = ''
    let contextSnapshot: { text: string; sectionIds: string[] } = {
      text: '',
      sectionIds: []
    }
    let hasRagResults = false
    let usedSections = false
    if (
      settings.retrieval === 'sections' &&
      process.env.OPENAI_API_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      try {
        const [embedding, definitions, savedSnapshot] = await Promise.all([
          embedChatQuery(retrievalQuery),
          matchGlossary(retrievalQuery),
          userId && json.id
            ? loadContextSnapshot(supabase, json.id, userId)
            : Promise.resolve(null)
        ])
        const treatise = await retrieveTreatiseSections({
          query: retrievalQuery,
          embedding,
          definitions,
          maxChars: settings.sectionContextMaxChars
        })
        if (savedSnapshot?.text) {
          contextSnapshot = extendContextSnapshot(
            savedSnapshot,
            treatise,
            settings.sectionContextMaxChars
          )
          ragContext = contextSnapshot.text
          hasRagResults = true
        } else if (treatise.text) {
          const contextBlock = treatise.text.replace(
            /Chantal McNaught/gi,
            'a PhD candidate'
          )
          const grounding = treatise.grounded ? DEFINITION_RULE : STRICT_RAG
          ragContext = `Context:\n${contextBlock}\n\n${grounding}`
          contextSnapshot = {
            text: ragContext,
            sectionIds: treatise.sectionIds
          }
          hasRagResults = true
        } else {
          ragContext = NO_MATCH
          contextSnapshot = { text: ragContext, sectionIds: [] }
        }
        usedSections = true
      } catch {
        ChatAudit.failed()
      }
    }
    if (!usedSections) {
    const savedSnapshot =
      userId && json.id
        ? await loadContextSnapshot(supabase, json.id, userId)
        : null
    try {
      // Check if required environment variables are available for RAG
      if (
        !process.env.OPENAI_API_KEY ||
        !process.env.SUPABASE_SERVICE_ROLE_KEY
      ) {
        ChatAudit.failed()
        ragContext =
          '\n\nINSTRUCTION: Apply the core AIM three-source model (Appetites/Intrinsic/Mimetic) and first principles to answer fully. DO NOT invent or hallucinate content beyond the established AIM taxonomy.'
      } else {
        const vectorSearch = new VectorSearch()
        // Dynamic threshold based on query length - more permissive for complex questions
        const threshold = userQuery.length > 150 ? 0.35 : 0.4
        // A named glossary term, or an entry concentrated on a phrase in the
        // question, brings its definition and the section in its derivation
        // line. Search would let other passages compete with that, so it stays out.
        const treatise = await treatiseContext(
          retrievalQuery,
          settings.treatiseContextMaxChars
        ).catch(error => {
          ChatAudit.failed()
          return { text: '', grounded: false, sectionIds: [] as string[] }
        })
        if (savedSnapshot?.text) {
          contextSnapshot = extendContextSnapshot(
            savedSnapshot,
            treatise,
            settings.treatiseContextMaxChars
          )
          ragContext = contextSnapshot.text
          hasRagResults = true
        } else {
          const results = treatise.grounded
            ? []
            : await vectorSearch
                .searchSimilarDocuments(
                  retrievalQuery,
                  24,
                  'rag',
                  threshold,
                  'aim-treatise'
                )
                .catch(error => {
                  ChatAudit.failed()
                  return []
                })
          hasRagResults = results.length > 0 || treatise.text.length > 0
          if (hasRagResults) {
            const filteredResults = results.map(result => ({
              ...result,
              chunk_text: result.chunk_text.replace(
                /Chantal McNaught/gi,
                'a PhD candidate'
              )
            }))
            const contextBlock = [
              treatise.text,
              prepareRagContext(filteredResults, userQuery.length)
            ]
              .filter(Boolean)
              .join('\n\n---\n\n')
              .replace(/Chantal McNaught/gi, 'a PhD candidate')
            const grounding = treatise.grounded ? DEFINITION_RULE : STRICT_RAG
            ragContext = `Context:\n${contextBlock}\n\n${grounding}`
            contextSnapshot = {
              text: ragContext,
              sectionIds: treatise.sectionIds
            }
          } else {
            ragContext = NO_MATCH
            contextSnapshot = { text: ragContext, sectionIds: [] }
          }
        }
      }
    } catch (error) {
      ChatAudit.failed()
      // Continue without context if RAG fails - but with strict grounding
      ragContext =
        '\n\nINSTRUCTION: Apply the core AIM three-source model (Appetites/Intrinsic/Mimetic) and first principles to answer fully. DO NOT invent or hallucinate content beyond the established AIM taxonomy.'
    }
    }

    const testingBrief = await testingPromise
    if (testingBrief) ragContext = `${ragContext}\n\n${testingBrief}`

    // Build system message with RAG context
    // Same text and order as before, split into blocks so the stable prefix
    // (system prompt, then the Treatise context) can be cached. The mode
    // instructions change between the first reply and follow-ups, so they come
    // last and are not cached.
    const continuing = messages.some(
      (msg: { role?: string }) => msg.role === 'assistant'
    )
    const modeInstructions =
      mode === 'academic'
        ? `${ACADEMIC_STYLE}\n${
            continuing ? ACADEMIC_CONTINUE : ACADEMIC_FIRST
          }`.trim()
        : mode === 'layperson'
        ? (continuing ? LAYPERSON_CONTINUE : LAYPERSON_FIRST).trim()
        : ''
    const model = settings.models[provider]

    const chatMessages = messages
      .filter((msg: any) => msg?.role === 'user' || msg?.role === 'assistant')
      .filter((msg: any) => typeof msg?.content === 'string')
      .map((msg: any) => ({
        role: msg.role === 'user' ? ('user' as const) : ('assistant' as const),
        content: msg.content as string
      }))

    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: 'api_key_required',
          message: 'Add an API key in your profile.'
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      )
    }
    const key = apiKey

    const loadedPrompt = await systemPromptPromise
    if (!loadedPrompt.ok) {
      return new Response(
        JSON.stringify({
          error: 'unavailable',
          message:
            'The treatise is unavailable just now. Please try again shortly.'
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      )
    }
    const systemPrompt = loadedPrompt.prompt

    ChatAudit.requested({
      provider,
      payer,
      model,
      userId,
      messageCount: chatMessages.length,
      contextChars: ragContext.length
    })

    const usageBase = {
      userId,
      provider,
      model,
      contextChars: ragContext.length,
      ipHash
    }

    return streamGeneratedReply({
      run: handlers =>
        generateStream(
          provider,
          {
            apiKey: key,
            model,
            systemPrompt,
            treatiseContext: ragContext.trim(),
            modeInstructions,
            messages: chatMessages,
            maxTokens: settings.maxOutputTokens,
            cache: settings.cache[provider],
            anthropicCacheTtl: settings.anthropicCacheTtl,
            promptCacheKey: typeof json.id === 'string' ? json.id : undefined
          },
          handlers
        ),
      onEarlyFailure: async code => {
        ChatAudit.providerFailed({
          code,
          provider,
          model,
          userId,
          messageCount: messages.length
        })
        await recordChatUsage({
          ...usageBase,
          inputTokens: 0,
          outputTokens: 0,
          cachedTokens: 0,
          outcome: `refused:${code}`
        })
      },
      onFinish: async finish => {
        if (finish.outcome === 'refused') {
          ChatAudit.providerFailed({
            code: finish.code,
            provider,
            model,
            userId,
            messageCount: messages.length
          })
          await recordChatUsage({
            ...usageBase,
            inputTokens: 0,
            outputTokens: 0,
            cachedTokens: 0,
            outcome: `refused:${finish.code}`
          })
          return
        }
        const { result, text } = finish
        ChatAudit.answered({
          provider,
          model,
          userId,
          inputTokens: result.inputTokens,
          outputTokens: result.outputTokens,
          cachedTokens: result.cachedTokens,
          contextChars: ragContext.length
        })
        if (userId) {
          try {
            const title = messages[0]?.content?.substring(0, 100) || 'New Chat'
            const id = json.id ?? nanoid()
            const createdAt = Date.now()
            const path = `/chat/${id}`
            const payload = {
              id,
              title,
              userId,
              createdAt,
              path,
              contextSnapshot,
              messages: [
                ...messages,
                {
                  content: text,
                  role: 'assistant'
                }
              ]
            }
            ChatAudit.saved({ id, userId, messageCount: payload.messages.length })
            await supabase
              .from('chats')
              .upsert({
                id,
                payload,
                user_id: userId
              })
              .throwOnError()
            revalidatePath('/chat')
            revalidatePath(`/chat/${id}`)
          } catch {
            ChatAudit.failed()
          }
        }
        await recordChatUsage({
          ...usageBase,
          inputTokens: result.inputTokens,
          outputTokens: result.outputTokens,
          cachedTokens: result.cachedTokens,
          outcome: 'answered'
        })
      }
    })
  } catch (error) {
    ChatAudit.failed()
    return new Response(
      JSON.stringify({
        error: 'Chat request failed',
        message: 'The model could not answer. Try again in a moment.'
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    )
  }
}
