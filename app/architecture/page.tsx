import { Metadata } from 'next'
import Link from 'next/link'
import { HiArrowRight } from 'react-icons/hi'
import { AskAI, AskAIGroup } from '@/components/ask-ai'
import { ArchitectureHash } from '@/components/architecture-hash'
import { AIMIntegrationEquation } from '@/components/aim-definitions'
import { DecisionHubDiagram } from '@/components/decision-hub-diagram'
import { GlossaryProseView } from '@/components/glossary-prose'
import {
  MinimalArchitecture,
  type ArchitectureComponent,
  type ConstructionPremise,
  type PremiseStanding
} from '@/lib/architecture-data'
import { ArchitectureSpecifications } from '@/lib/architecture-specifications'
import { GlossaryText } from '@/lib/glossary-text'
import { SITE_OG_IMAGE } from '@/lib/site'
import { loadCorpusIndex, loadTreatiseChapter } from '@/lib/treatise'

const standingStyles: Record<PremiseStanding, string> = {
  'specified by the architecture': 'bg-primary-50 text-primary-900 border-primary-200',
  'derived from the architecture': 'bg-note-50 text-note-800 border-note-200'
}

export const dynamic = 'force-dynamic'

function ArchitectureJsonLd({
  components
}: {
  components: (ArchitectureComponent & { formal: string })[]
}) {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ScholarlyArticle',
        '@id': 'https://aimtheory.org/architecture#article',
        headline: MinimalArchitecture.title,
        description: MinimalArchitecture.hero,
        author: {
          '@type': 'Person',
          '@id': 'https://aimtheory.org/#YuleGuttenbeil',
          name: 'Yule Guttenbeil'
        },
        publisher: { '@id': 'https://aimtheory.org/#organization' },
        mainEntityOfPage: 'https://aimtheory.org/architecture',
        about: {
          '@type': 'CreativeWork',
          '@id': 'https://aimtheory.org/#AIMFramework',
          name: 'AIM Framework'
        }
      },
      {
        '@type': 'ItemList',
        '@id': 'https://aimtheory.org/architecture#components',
        name: 'The four primary components and the Belief Space',
        numberOfItems: components.length,
        itemListElement: components.map((component, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: component.name,
          description: GlossaryText.prose(component.formal)
        }))
      }
    ]
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  )
}

export const metadata: Metadata = {
  title: MinimalArchitecture.title,
  description: MinimalArchitecture.hero,
  alternates: { canonical: '/architecture' },
  openGraph: {
    title: 'The Minimal Architecture | The AIM Framework',
    description: MinimalArchitecture.hero,
    url: '/architecture',
    images: [SITE_OG_IMAGE],
    type: 'article'
  }
}

function PremiseCard({ premise }: { premise: ConstructionPremise }) {
  return (
    <article
      id={premise.slug}
      className="scroll-mt-24 rounded-xl border border-gray-200 bg-background p-6 shadow-sm"
    >
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-action text-base font-bold text-action-foreground">
          {premise.number}
        </span>
        <h3 className="text-xl font-bold text-gray-900">{premise.title}</h3>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
            standingStyles[premise.standing]
          }`}
        >
          {premise.standing}
        </span>
      </div>
      <p className="text-base leading-relaxed text-gray-800">
        {premise.statement}
      </p>
      {premise.gloss && (
        <p className="mt-3 text-base leading-relaxed text-gray-700">
          {premise.gloss}
        </p>
      )}
      {premise.note && (
        <p className="mt-3 text-sm text-gray-600">{premise.note}</p>
      )}
      <p className="mt-3 text-sm text-gray-600">
        <span className="font-medium text-gray-800">Carried by: </span>
        {premise.carriedBy}
      </p>
      <details className="group mt-4">
        <summary className="cursor-pointer select-none text-sm font-medium text-primary-700 hover:underline">
          Foundational citations
        </summary>
        <p className="mt-3 text-xs text-gray-500">
          AIM Treatise, Chapter 4, Section 4.2.1
        </p>
        <ul className="mt-2 space-y-1">
          {premise.citations.map(citation => (
            <li key={citation} className="text-xs text-gray-600">
              {citation}
            </li>
          ))}
        </ul>
      </details>
      <AskAIGroup questions={premise.ask} heading={null} className="mt-4" />
    </article>
  )
}

export default async function ArchitecturePage() {
  const [chapter, index] = await Promise.all([
    loadTreatiseChapter('4'),
    loadCorpusIndex()
  ])
  if (!chapter?.markdown) {
    throw new Error(
      'Chapter 4 is not published, so the formal definitions on this page cannot be shown.'
    )
  }
  const components = MinimalArchitecture.components.map(component => ({
    ...component,
    formal: ArchitectureSpecifications.cited(
      ArchitectureSpecifications.of(chapter.markdown, component.section),
      index
    )
  }))

  return (
    <div className="bg-background">
      <ArchitectureJsonLd components={components} />
      <ArchitectureHash />

      <section className="border-b border-gray-100 bg-gray-50 py-14">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
            The Minimal Architecture
          </h1>
          {MinimalArchitecture.lead.map(paragraph => (
            <p
              key={paragraph.slice(0, 24)}
              className="mb-4 text-lg leading-relaxed text-gray-700"
            >
              {paragraph}
            </p>
          ))}
          <p className="text-sm text-gray-500">
            AIM Treatise, Chapter 4, Sections 4.3 and 4.3.6.
          </p>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-6 text-2xl font-bold text-gray-900">
            The four primary components and the Belief Space
          </h2>
          <div className="space-y-6">
            {components.map(component => (
              <article
                key={component.slug}
                id={component.slug}
                className="scroll-mt-24"
              >
                <h3 className="text-xl font-bold text-gray-900">
                  {component.name}
                  <span className="ml-2 text-sm font-medium text-gray-500">
                    Section {component.section}
                  </span>
                </h3>
                <p className="mt-2 text-base leading-relaxed text-gray-800">
                  {component.plain}
                </p>
                <details className="group mt-3">
                  <summary className="cursor-pointer select-none text-sm font-medium text-primary-700 hover:underline">
                    Formal definition
                  </summary>
                  <GlossaryProseView
                    text={component.formal}
                    className="mt-3 text-base leading-relaxed text-gray-800"
                  />
                </details>
              </article>
            ))}
          </div>

          <p className="mb-4 mt-10 text-base leading-relaxed text-gray-800">
            The four primary components and the Belief Space are summarised
            below.
          </p>
          <table className="w-full table-fixed border-collapse text-left text-sm text-gray-800">
            <thead>
              <tr className="border-b border-gray-300">
                <th className="w-[26%] py-2 pr-2 align-bottom font-semibold">
                  Component
                </th>
                <th className="w-[42%] py-2 pr-2 align-bottom font-semibold">
                  What it does
                </th>
                <th className="w-[32%] py-2 align-bottom font-semibold">
                  How it stops
                </th>
              </tr>
            </thead>
            <tbody>
              {MinimalArchitecture.componentTable.map(row => (
                <tr
                  key={row.component}
                  className="border-b border-gray-200 align-top"
                >
                  <th className="py-3 pr-2 font-medium">{row.component}</th>
                  <td className="py-3 pr-2">{row.does}</td>
                  <td className="py-3">{row.stops}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <details className="group mt-3">
            <summary className="cursor-pointer select-none text-sm font-medium text-primary-700 hover:underline">
              Formal note
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              The Observer row is read subject to the Minimum Installation
              Condition (4.3.3.1): in the social special case its output
              terminates asymmetrically, positive-valence installation being
              interminable in the M-channel until acquisition, which then
              re-ranks the Object-field, and negative-valence installation
              terminating pursuit while retaining monitoring-Salience.
            </p>
          </details>
          <p className="mt-3 text-sm text-gray-500">
            AIM Treatise, Chapter 4, Section 4.4.2.
          </p>

          <div className="mt-10 space-y-8">
            <DecisionHubDiagram />
            <AIMIntegrationEquation />
          </div>
        </div>
      </section>

      <section
        id="operational-loop"
        className="scroll-mt-24 border-t border-gray-100 bg-gray-50 py-12"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-2xl font-bold text-gray-900">
            The operational loop
          </h2>
          {MinimalArchitecture.loop.map(paragraph => (
            <p
              key={paragraph.slice(0, 24)}
              className="mb-4 text-base leading-relaxed text-gray-800"
            >
              {paragraph}
            </p>
          ))}
          <p className="text-base leading-relaxed text-gray-800">
            {MinimalArchitecture.appendix.split('Appendix A')[0]}
            <Link
              href="/treatise/appendix-a"
              className="font-semibold text-primary-700 underline hover:text-primary-800"
            >
              Appendix A
            </Link>
            {MinimalArchitecture.appendix.split('Appendix A')[1]}
          </p>
          <p className="mt-3 text-sm text-gray-500">
            AIM Treatise, Chapter 4, Sections 4.4 and 4.6.6.
          </p>
        </div>
      </section>

      <section
        id={MinimalArchitecture.premisesAnchor}
        className="scroll-mt-24 py-12"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-2xl font-bold text-gray-900">
            What it was built from
          </h2>
          {MinimalArchitecture.builtFrom.map(paragraph => (
            <p
              key={paragraph.slice(0, 24)}
              className="mb-4 text-base leading-relaxed text-gray-800"
            >
              {paragraph}
            </p>
          ))}
          <nav
            className="mb-6 flex flex-wrap gap-2 text-sm"
            aria-label="Construction Premises"
          >
            {MinimalArchitecture.premises.map(premise => (
              <a
                key={premise.slug}
                href={`#${premise.slug}`}
                className="rounded-md bg-background px-2.5 py-1 text-gray-700 ring-1 ring-gray-200 hover:bg-primary-50 hover:text-primary-700"
              >
                {premise.number}. {premise.title.replace(/ \(.*\)$/, '')}
              </a>
            ))}
          </nav>
          <div className="space-y-6">
            {MinimalArchitecture.premises.map(premise => (
              <PremiseCard key={premise.number} premise={premise} />
            ))}
          </div>

          <p className="mt-8 text-sm text-gray-500">
            AIM Treatise, Chapter 4, Sections 4.2.1 and 4.4.2.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <AskAI
              variant="button"
              question="Walk me through how the four primary components, the Belief Space and the operational loop fit together."
              label="Ask how the architecture fits together"
            />
            <Link
              href="/theory"
              className="inline-flex items-center justify-center rounded-lg border-2 border-primary-600 bg-background px-5 py-3 text-base font-semibold text-primary-600 transition hover:bg-primary-50"
            >
              Read the theory
              <HiArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
