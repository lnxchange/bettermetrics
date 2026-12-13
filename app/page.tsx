import { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { HiArrowRight } from 'react-icons/hi'
import { AIMDefinitionsShort } from '@/components/aim-definitions'
import { FrameworkCore } from '@/components/framework-core'
import { AskAI, AskAIGroup } from '@/components/ask-ai'
import { TwoQuestionDiagnostic } from '@/components/two-question-diagnostic'
import { DecisionHubDiagram } from '@/components/decision-hub-diagram'

export const metadata: Metadata = {
  title: { absolute: 'The AIM Framework | A Unifying General Theory of Human Motivation' },
  description:
    'A unifying general theory of human motivation: three sources of wanting (Appetites, Intrinsic Motivation, Mimetic Desire), one decision signal, and what mixing hides.',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'The AIM Framework | A Unifying General Theory of Human Motivation',
    description:
      'Three sources of wanting, one decision signal, and what gets lost in the mixing.',
    url: '/',
    images: [{ url: '/aim-og.png', width: 1200, height: 630, alt: 'The AIM Framework: Appetites, Intrinsic Motivation, Mimetic Desire' }],
    locale: 'en_US',
    type: 'website'
  }
}

export default function HomePage() {
  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-slate-800">
        <div className="absolute inset-0 bg-[url('/grid-pattern.svg')] opacity-10"></div>
        <div className="relative mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <h1 className="mb-6 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            A Unifying General Theory of Human Motivation
          </h1>
          <p className="max-w-3xl text-xl text-blue-100">
            The AIM Framework is a model of the system that produces wanting. Three systems in
            the brain each produce a signal. One tracks what the body needs (<Link
              href="/glossary/appetites-a"
              className="font-semibold text-white underline hover:text-blue-100"
            >Appetites</Link>). One
            runs thinking and problem-solving, and rewards what is worth doing for its own
            sake (<Link
              href="/glossary/intrinsic-motivation-i"
              className="font-semibold text-white underline hover:text-blue-100"
            >Intrinsic Motivation</Link>). One
            tracks what stands out as salient around you (<Link
              href="/glossary/mimetic-desire-m"
              className="font-semibold text-white underline hover:text-blue-100"
            >Mimetic Desire</Link>). A <Link
              href="/glossary/decision-hub"
              className="font-semibold text-white underline hover:text-blue-100"
            >Decision Hub</Link> merges
            them into a single sense of how much you want something, and acts on it.
          </p>
          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap">
            <AskAI
              variant="button"
              question="Explain the AIM Framework to me in plain terms, as if I have never heard of it."
              label="Ask the AI to explain it"
              className="bg-white text-slate-900 hover:bg-blue-50"
            />
            <Link
              href="/theory"
              className="inline-flex items-center rounded-lg border-2 border-white px-5 py-3 text-base font-semibold text-white transition hover:bg-white/10"
            >
              Read the theory
              <HiArrowRight className="ml-2 h-5 w-5" />
            </Link>
            <Link
              href="/architecture"
              className="inline-flex items-center rounded-lg border-2 border-white px-5 py-3 text-base font-semibold text-white transition hover:bg-white/10"
            >
              The minimal architecture
              <HiArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* How the system works */}
      <section id="how-it-works" className="scroll-mt-20 py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-3xl font-bold text-gray-900">How the system works</h2>
          <p className="mb-6 text-lg text-gray-700">
            A Body Manager reports what the body lacks, a Thinker holds beliefs and pursues
            what is rewarding in the doing, and an Observer continuously reads which objects in
            the surrounding field stand out as valuable. All three feed a Decision Hub, which
            converts them into one value per option and selects an action. (Candidate brain
            systems: homeostatic signalling for the Body Manager, the dopaminergic system for
            the Thinker, the mirror neuron system for the Observer, and the ventromedial
            prefrontal cortex and ventral striatum for the Decision Hub.)
          </p>
          <DecisionHubDiagram />

          <h3 className="mb-3 mt-10 text-2xl font-bold text-gray-900">
            The asymmetry: two deficits and one Salience signal
          </h3>
          <p className="mb-4 text-lg text-gray-700">
            The three signals are not the same kind of report. Appetites, from the Body
            Manager, and Intrinsic Motivation, from the Thinker, each report a deficit:
            something is missing, and the right object would close it. Hunger ends when you
            eat. The Observer reports something
            else, which is Salience: where value appears to be. It reports no deficit, so
            there is nothing to close and it has no off switch.
          </p>

          <h3 className="mb-3 mt-8 text-2xl font-bold text-gray-900">M is a Salience signal</h3>
          <p className="mb-4 text-lg text-gray-700">
            The name Mimetic Desire points to its most familiar case, wanting what other
            people visibly want. The signal itself is simply Salience: <em>this stands out as worth
            having</em>. It works the same way for a limited edition, a new phone in a shop
            window or a queue outside a door as it does for a friend&apos;s new car. Valuing
            what others value is one case of Salience, not a separate mechanism.
          </p>

          <h3 className="mb-3 mt-8 text-2xl font-bold text-gray-900">What the merge loses</h3>
          <p className="mb-4 text-lg text-gray-700">
            The Decision Hub weighs the three signals and adds them into one value. A want of strength 6 could be
            2&nbsp;+&nbsp;1&nbsp;+&nbsp;3 or 0&nbsp;+&nbsp;0&nbsp;+&nbsp;6, and nothing that sees
            only the 6 can tell which. Because the Decision Hub has only one category to receive them
            in, a Salience reading is felt as a deficit. That is why the part of a want that
            came from Salience is not satisfied by getting the thing: there was no deficit to
            close.
          </p>
          <p className="mb-8 text-lg text-gray-700">
            Among everything else in the field, each person&apos;s Observer reads what the
            people around them are pursuing, so the same loop also runs between people. The framework builds outward from there
            without adding new parts.
          </p>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
              <h4 className="mb-2 font-bold text-gray-900">Taken from established research</h4>
              <p className="text-sm text-gray-700">
                The brain converts different kinds of value into one common currency before
                choosing. People sincerely invent reasons for choices they cannot introspect.
                Other people&apos;s valuations register faster than awareness. Beliefs update
                from prior belief and new evidence. Causes are sought in agents first.
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
              <h4 className="mb-2 font-bold text-gray-900">Follows mathematically</h4>
              <p className="text-sm text-gray-700">
                Once the signals are merged, which source produced which part cannot be
                recovered.
              </p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
              <h4 className="mb-2 font-bold text-gray-900">The AIM Framework&apos;s own claims</h4>
              <p className="text-sm text-gray-700">
                There are exactly three sources, each with its own satiation pattern; M, as
                Salience, never satiates. M adds value to objects that already serve A or I.
                M can&apos;t create objects of its own.
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm text-gray-600">
            The AIM Framework is a theory of motivation, not of all cognition, and it builds on
            Self-Determination Theory, behavioural economics and mimetic theory rather than
            replacing them.{' '}
            <Link href="/about#claims" className="text-blue-600 hover:underline">
              What it claims and does not claim
            </Link>
          </p>
          <AskAIGroup
            questions={[
              'Why does merging three signals into one make the source unrecoverable?',
              'How can M be a Salience signal when it is felt as a deficit?',
              'Which parts of the AIM Framework are established science and which are new?'
            ]}
          />
        </div>
      </section>

      {/* Three sources */}
      <section className="bg-gray-50 py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-2 text-3xl font-bold text-gray-900">Three sources of wanting</h2>
          <p className="mb-8 max-w-3xl text-lg text-gray-600">
            Each has its own satiation pattern and its own tell.
          </p>
          <AIMDefinitionsShort />
          <AskAIGroup
            questions={[
              'Is wanting to be with other people Intrinsic or Mimetic?',
              'Can one object carry all three sources at once?',
              'Where does money fit: Appetite, Intrinsic, or Mimetic?'
            ]}
          />
        </div>
      </section>

      {/* Why it matters */}
      <section className="py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-3xl font-bold text-gray-900">Why it matters</h2>
          <p className="mb-4 text-lg text-gray-700">
            The merged value records <em>how much</em> you want something but not{' '}
            <em>why</em>. Asked why you chose, the brain does not answer &ldquo;I don&apos;t
            know.&rdquo; It builds a plausible story and believes it. Wants that came from
            Salience are the most likely to be misread, because they are felt as a deficit,
            arrive before awareness, and leave nothing behind to check.
          </p>
          <p className="mb-4 text-lg text-gray-700">
            So asking people what they want, or watching what they choose, tells you how much
            they want something but not why. Consumer research, welfare economics and therapy
            often have only these two to go on, and neither shows why.
          </p>
          <p className="text-lg text-gray-700">
            Naming the cause is what turned description into treatment in medicine. The AIM
            Framework proposes a cause for wanting, stated so it can be tested.
          </p>
          <AskAIGroup
            questions={[
              'How can anything be done about a want I cannot see the source of?',
              'What does the AIM Framework mean by the Romantic Lie?'
            ]}
          />
        </div>
      </section>

      {/* Two-Question Diagnostic */}
      <section id="diagnostic" className="scroll-mt-20 bg-gray-50 py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-2 text-3xl font-bold text-gray-900">Try the Two-Question Diagnostic</h2>
          <p className="mb-6 text-lg text-gray-600">
            Introspection cannot read the source directly, but you can test which conditions
            a want depends on. Two questions, by elimination.
          </p>
          <TwoQuestionDiagnostic />
        </div>
      </section>

      {/* The framework */}
      <section className="py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-2 text-3xl font-bold text-gray-900">The framework itself</h2>
          <FrameworkCore />
        </div>
      </section>

      {/* Where to go next */}
      <section className="bg-gray-50 py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-8 text-3xl font-bold text-gray-900">Where to go next</h2>
          <div className="grid gap-6 md:grid-cols-3">
            <Link
              href="/theory"
              className="group rounded-xl border border-gray-200 bg-white p-6 transition hover:border-blue-400 hover:shadow-md"
            >
              <h3 className="mb-2 text-lg font-bold text-gray-900">The theory</h3>
              <p className="mb-3 text-sm text-gray-600">
                The architecture in seven short sections: sources, integration, opacity,
                confabulation, parasitism, satiation, and the patch.
              </p>
              <span className="inline-flex items-center text-sm text-blue-600 group-hover:underline">
                Read <HiArrowRight className="ml-1 h-4 w-4" />
              </span>
            </Link>
            <Link
              href="/architecture"
              className="group rounded-xl border border-gray-200 bg-white p-6 transition hover:border-blue-400 hover:shadow-md"
            >
              <h3 className="mb-2 text-lg font-bold text-gray-900">The minimal architecture</h3>
              <p className="mb-3 text-sm text-gray-600">
                The Framework rests on the architecture (4.3 to 4.4.2), and every claim in the
                chapters that follow is derived from it.
              </p>
              <span className="inline-flex items-center text-sm text-blue-600 group-hover:underline">
                Read <HiArrowRight className="ml-1 h-4 w-4" />
              </span>
            </Link>
            <Link
              href="/chat"
              className="group rounded-xl border border-blue-200 bg-blue-50 p-6 transition hover:border-blue-400 hover:shadow-md"
            >
              <h3 className="mb-2 text-lg font-bold text-gray-900">Ask the AI</h3>
              <p className="mb-3 text-sm text-gray-700">
                The corpus behind the chat is the full Treatise and research archive, kept
                current. Specific questions get specific answers.
              </p>
              <span className="inline-flex items-center text-sm text-blue-700 group-hover:underline">
                Open the chat <HiArrowRight className="ml-1 h-4 w-4" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Author strip */}
      <section className="py-14">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 sm:flex-row sm:px-6 lg:px-8">
          <Image
            src="/20250911-lex-nova-web-res-106.jpg"
            alt="Yule Guttenbeil"
            width={112}
            height={112}
            className="h-28 w-28 shrink-0 rounded-full object-cover shadow"
          />
          <div>
            <p className="text-lg text-gray-800">
              The AIM Framework is the work of <strong>Yule Guttenbeil</strong>, a technology lawyer,
              sound engineer and music producer, with a commerce degree in management. That
              engineering practice is what enabled him to apply engineering concepts to the
              definitional problem the framework addresses. The framework is his account of
              wanting, written so psychology, economics and neuroscience can share one set of
              definitions.
            </p>
            <Link
              href="/about"
              className="mt-2 inline-flex items-center text-blue-600 hover:underline"
            >
              About the author and the book <HiArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
