import { Metadata } from 'next'
import Link from 'next/link'
import { HiArrowRight } from 'react-icons/hi'
import { AIMDefinitionsShort, AIMIntegrationEquation, MimeticPremium } from '@/components/aim-definitions'
import { FrameworkCore } from '@/components/framework-core'
import { AskAI, AskAIGroup } from '@/components/ask-ai'
import { DecisionHubDiagram } from '@/components/decision-hub-diagram'
import { SITE_OG_IMAGE } from '@/lib/site'

const THEORY_TITLE = 'AIM Theory of Motivation Explained'
const THEORY_DESCRIPTION =
  'The AIM theory of motivation: wanting comes from Appetites, Intrinsic Motivation, and Mimetic Desire, merged into one decision signal.'

export const metadata: Metadata = {
  title: { absolute: THEORY_TITLE },
  description: THEORY_DESCRIPTION,
  alternates: { canonical: '/theory' },
  openGraph: {
    title: THEORY_TITLE,
    description: THEORY_DESCRIPTION,
    url: '/theory',
    images: [SITE_OG_IMAGE],
    type: 'article'
  }
}

const sections = [
  { id: 'sources', label: 'Three sources' },
  { id: 'integration', label: 'One signal' },
  { id: 'opacity', label: 'Source Opacity' },
  { id: 'confabulation', label: 'Confabulation' },
  { id: 'parasitism', label: 'Object Parasitism' },
  { id: 'satiation', label: 'Satiation' },
  { id: 'patch', label: 'The Knowledge Patch' },
  { id: 'applications', label: 'Applications' }
]

const applications: { domain: string; question: string }[] = [
  { domain: 'Economics', question: 'How does the AIM Framework explain the Easterlin Paradox and Veblen goods?' },
  { domain: 'Money and debt', question: 'Why does the AIM Treatise treat the part of interest above bounded cost as a Mimetic Premium?' },
  { domain: 'Law and justice', question: 'How does the AIM Framework define freedom, coercion and justice without importing moral premises?' },
  { domain: 'Psychology', question: 'How does the AIM Framework relate to Self-Determination Theory, and where do they differ?' },
  { domain: 'Organisations', question: 'What does the AIM Framework say about status tournaments at work and how to protect intrinsic motivation?' },
  { domain: 'Health and policy', question: 'How would the AIM Framework separate need from socially amplified demand in health policy?' },
  { domain: 'Marketing', question: 'How does the AIM Framework account for why some products go viral and others do not?' },
  { domain: 'Education', question: 'How does the AIM Framework explain the crowding-out of curiosity by grades and status?' },
  { domain: 'Social media', question: 'What does the AIM Framework predict about high-visibility platforms and mimetic crisis?' },
  { domain: 'Artificial intelligence', question: 'What does Appendix C of the Treatise say about applying the architecture of the AIM Framework to AI?' },
  { domain: 'Violence and crisis', question: 'How does the AIM Framework derive violence and scapegoating as architectural outputs?' },
  { domain: 'Governance', question: 'What is the governance architecture in the AIM Framework and what does it try to secure?' }
]

function Section({
  id,
  number,
  title,
  children
}: {
  id: string
  number: number
  title: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-gray-100 py-12 first:border-t-0">
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary-600">Part {number}</p>
      <h2 className="mb-5 text-3xl font-bold text-gray-900">{title}</h2>
      {children}
    </section>
  )
}

const P = ({ children }: { children: React.ReactNode }) => (
  <p className="mb-4 text-lg leading-relaxed text-gray-700">{children}</p>
)

export default function TheoryPage() {
  return (
    <div className="bg-background">
      <section className="border-b border-gray-100 bg-gray-50 py-14">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
            The AIM theory of motivation
          </h1>
          <p className="text-lg text-gray-700">
            The AIM theory of motivation says wanting comes from three sources: Appetites,
            Intrinsic Motivation, and Mimetic Desire. The brain adds all three into a single
            feeling of wanting, and in doing so loses track of which source each want came
            from. Most of what the theory explains follows from that one loss: why some wants
            end and others never do, why people misread their own motives, and why a group
            under strain looks for someone to blame.
          </p>
          <FrameworkCore
            className="mt-8"
            lead="The eight short parts below walk through it. The full statement is Chapter 4, which sets out the architecture, and Appendix A, which gives its mathematics."
          />
          <nav className="mt-6 flex flex-wrap gap-2 text-sm" aria-label="Sections">
            {sections.map(s => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="rounded-md bg-background px-2.5 py-1 text-gray-700 ring-1 ring-gray-200 hover:bg-primary-50 hover:text-primary-700"
              >
                {s.label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Section id="sources" number={1} title="Three sources of wanting">
          <P>
            Every want the brain acts on draws on one or more of three sources. Each behaves
            in its own recognisable way, and one object can draw on all three at once: a meal
            answers hunger (A), can be a pleasure to cook and eat (I), and can signal status
            through what it cost (M).
          </P>
          <AIMDefinitionsShort />
          <AskAIGroup
            questions={[
              'Why does the AIM Framework say loneliness and the desire to connect are Intrinsic, not Mimetic?',
              'What would a fourth source of motivation have to show to be admitted?'
            ]}
          />
        </Section>

        <Section id="integration" number={2} title="One signal: the Decision Hub">
          <P>
            The brain cannot act on three signals at once. A Body Manager reports what the
            body lacks, a Thinker holds beliefs and pursues what is rewarding in the doing, and
            an Observer continuously reads which objects in the surrounding field stand out as
            valuable. All three feed a Decision Hub, which converts them into one value per
            option and selects an action. (Candidate brain systems: homeostatic signalling for
            the Body Manager, the dopaminergic system for the Thinker, the mirror neuron
            system for the Observer, and the ventromedial prefrontal cortex and ventral
            striatum for the Decision Hub.)
          </P>
          <DecisionHubDiagram />
          <AIMIntegrationEquation />
          <AskAIGroup
            questions={[
              'What are the four primary components of the AIM Framework architecture and what does each do?',
              'What is the Belief Space and how does it condition the Observer?'
            ]}
          />
        </Section>

        <Section id="opacity" number={3} title="Source Opacity">
          <P>Source Opacity is derived from the architecture.</P>
          <P>
            Summing three quantities into one is a many-to-one map. Whatever the sum, many
            combinations of A, I and M could have produced it, so nothing downstream can
            recover which one did. Introspection reads only the sum. That is not a failure of
            self-awareness; it is a mathematical property of adding things together.
          </P>
          <P>
            The cost falls hardest on Mimetic Desire. Appetites and Intrinsic Motivation each
            report a gap that some object would close. The Observer reports only where value
            sits, and carries no stopping point. Once mixed into the single value it can only
            be felt the way the other two are, as a lack. So getting the object closes
            nothing, because nothing was open. The source cannot be seen in the moment, but it
            can be inferred from how a want behaves over time (Part 7).
          </P>
          <AskAIGroup
            questions={[
              'Explain the Salience-Deficit Conflation Principle with an everyday example.',
              'If Source Opacity is permanent, what does the Two-Question Diagnostic actually read?'
            ]}
          />
        </Section>

        <Section id="confabulation" number={4} title="Confabulation, and why it points at people">
          <P>Confabulation is derived from the architecture.</P>
          <P>
            Asked why, the brain does not report &ldquo;no data.&rdquo; It constructs a
            plausible narrative from available material and presents it as the true reason.
            The person sincerely believes it. Challenge produces elaboration, and each
            articulation is new evidence for the self-model, so the story deepens under
            scrutiny rather than correcting.
          </P>
          <P>
            The stories have a characteristic shape. The mind learns about causes in a world
            full of other people, whose actions are vivid and easy to see; systemic causes are
            slow and diffuse, and have to be worked out deliberately. So the gap is filled
            with an author: &ldquo;I chose this because of who I am,&rdquo; or, when a
            population is in distress, &ldquo;they did this to us.&rdquo; That is the root of
            scapegoating.
          </P>
          <AskAIGroup
            questions={[
              'How does the Agent-Based Causal Default produce scapegoating from collective distress?',
              'What is the Presumption Against Scapegoating and its Three-Test Battery?'
            ]}
          />
        </Section>

        <Section id="parasitism" number={5} title="Object Parasitism and the Mimetic Premium">
          <P>Object Parasitism is derived from the architecture.</P>
          <P>
            Mimetic Desire does not invent its own objects. It attaches to things that already
            serve the body or an intrinsic pursuit and inflates their value by a Mimetic
            Premium that feels like a property of the thing. That is what makes it hard to
            detect: the A and I reasons for wanting the bigger house are genuinely present, and
            the premium rides on top of them with no phenomenology of its own.
          </P>
          <P>
            Every price can therefore be decomposed into an A-functional price, an I-adequate
            price, and a Mimetic Premium. The premium is paid as though status could be bought,
            but status exists only in how others value you, one person&apos;s gain in it is
            another&apos;s loss, and no one can buy how others value them.
          </P>
          <MimeticPremium />
          <AskAIGroup
            questions={[
              'What is the Status-Premium Duality?',
              'Why did black pepper stop being a status good, and what does that show about M?'
            ]}
          />
        </Section>

        <Section id="satiation" number={6} title="Why some wants end and one never does">
          <P>
            The three sources differ most in what happens after a want is met. Appetites
            recur: eat, and hunger ends until the body runs short again. Intrinsic Motivation
            deepens rather than ending: each pursuit closes when it is done, felt as
            accomplishment, and the interest carries on into the next. Mimetic Desire
            moves on: getting the object ends that want, and the Observer, still reading a
            field with no edge, settles on the next target. Reaching a status goal simply
            resets the comparison.
          </P>
          <P>
            This is why societies can reach material abundance without widespread wellbeing:
            surplus flows into status competition, spending rises, and welfare plateaus. It is
            also why a mimetic crisis, past a tipping point, flips suddenly rather than
            swinging back and forth: only the Mimetic channel has no brake of its own.
          </P>
          <AskAIGroup
            questions={[
              'What is the Mimetic Treadmill and the Reference-Set Reset?',
              'Why does the Treatise say mimetic crises end in a fold rather than a cycle?'
            ]}
          />
        </Section>

        <Section id="patch" number={7} title="The Knowledge Patch">
          <P>
            If the source cannot be read by introspection, it can still be inferred from how a
            want behaves across contexts. The Treatise&apos;s intervention, the Knowledge Patch,
            is seven operations that work by reopening questions the mind has closed too early
            on a wrong answer:
          </P>
          <ol className="mb-4 list-decimal space-y-1.5 pl-6 text-gray-700">
            <li><strong>AIM Vocabulary Acquisition</strong>, so the mimetic hypothesis is even representable.</li>
            <li><strong>Epistemic Suspension</strong>, tolerating &ldquo;I don&apos;t know&rdquo; as a stable state.</li>
            <li><strong>The Two-Question Diagnostic</strong>, source identification by elimination.</li>
            <li><strong>Behavioural Signatures</strong>, reading the pattern over time, in oneself and others.</li>
            <li><strong>The Presumption Against Scapegoating</strong>, with the Grievance Gateway and Three-Test Battery.</li>
            <li><strong>The Push-Pull Obligation Principle</strong>, for interpersonal obligation.</li>
            <li><strong>The Normality Fiction Breaker</strong>, for self-comparison against a mimetic template.</li>
          </ol>
          <div className="flex flex-wrap gap-3">
            <AskAI
              variant="button"
              question="Explain the seven operations of the Knowledge Patch and why the Treatise says vocabulary acquisition has to come first."
              label="Ask about the Knowledge Patch"
            />
            <Link
              href="/#diagnostic"
              className="inline-flex items-center rounded-lg border-2 border-primary-600 bg-background px-5 py-3 text-base font-semibold text-primary-600 transition hover:bg-primary-50"
            >
              Try the diagnostic
              <HiArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </div>
        </Section>

        <Section id="applications" number={8} title="Applications">
          <P>
            The same architecture, traced through markets, law, institutions and relationships.
            The Treatise and research corpus cover these in depth; the chat is the fastest route
            into any of them.
          </P>
          <div className="grid gap-3 sm:grid-cols-2">
            {applications.map(a => (
              <AskAI
                key={a.domain}
                question={a.question}
                className="h-auto justify-start rounded-lg border border-gray-200 bg-background px-4 py-3 text-left text-sm hover:border-primary-400"
                label={`${a.domain}: ${a.question}`}
              />
            ))}
          </div>
        </Section>

        <div className="border-t border-gray-100 py-12">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/architecture"
              className="inline-flex items-center justify-center rounded-lg bg-action px-5 py-3 text-base font-semibold text-action-foreground transition hover:bg-action-hover"
            >
              The minimal architecture
              <HiArrowRight className="ml-2 h-4 w-4" />
            </Link>
            <Link
              href="/glossary"
              className="inline-flex items-center justify-center rounded-lg border-2 border-primary-600 bg-background px-5 py-3 text-base font-semibold text-primary-600 transition hover:bg-primary-50"
            >
              Glossary
              <HiArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
