import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ReactMarkdown from 'react-markdown'

import { diagramFitScale, readDown } from '../lib/mermaid-layout'
import { linkTestingPage } from '../lib/site-links'

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message)
}

const sideways = `flowchart LR
    A[Acquisition event] --> H[Held set H_i]
    H --> P[Standing]`

const down = readDown(sideways)
assert(
  down.startsWith('flowchart TD'),
  'a left-to-right flowchart reads downward'
)
assert(
  down.includes('A[Acquisition event] --> H[Held set H_i]'),
  'the connections stay'
)
assert(!down.includes('LR'), 'the sideways direction is gone')

assert(
  readDown('flowchart TD\nA --> B').startsWith('flowchart TD'),
  'top-to-bottom stays'
)
assert(
  readDown('graph RL\nA --> B').startsWith('graph TD'),
  'right-to-left also reads downward'
)
assert(
  readDown(
    'flowchart TD\n  subgraph band\n    direction LR\n    A --> B\n  end'
  ).includes('direction TD'),
  'a sideways subgraph reads downward'
)
assert(
  readDown('sequenceDiagram\n  Alice->>Bob: hello').includes('sequenceDiagram'),
  'a sequence diagram is not rewritten'
)

const phone = diagramFitScale(390, 280)
assert(phone > 1 && phone < 1.5, 'a narrow chart grows to the phone width')
const wide = diagramFitScale(390, 2200)
assert(
  wide < 0.2,
  'a sideways chart would still be tiny, which is why it is turned'
)
assert(
  diagramFitScale(1400, 280) === 1.5,
  'a wide screen does not blow the figure up'
)

const prose = linkTestingPage('The current account is at /testing.')
assert(
  prose === 'The current account is at [/testing](/testing).',
  'a bare testing path becomes a link'
)
assert(
  linkTestingPage('See [/testing](/testing) and [the page](/testing).') ===
    'See [/testing](/testing) and [the page](/testing).',
  'an existing link is not wrapped again'
)
assert(
  linkTestingPage('https://aimtheory.org/testing') ===
    'https://aimtheory.org/testing',
  'a full address is left as written'
)
assert(
  linkTestingPage('Open /testing/fixture') === 'Open /testing/fixture',
  'a longer path is not cut down to /testing'
)
assert(
  linkTestingPage('Use `/testing` in ```\n/testing\n```') ===
    'Use `/testing` in ```\n/testing\n```',
  'code keeps the path as text'
)

const Markdown = ReactMarkdown as unknown as (props: {
  children: string
}) => ReactElement
const html = renderToStaticMarkup(
  createElement(Markdown, {
    children: linkTestingPage('The current account is at /testing.')
  })
)
assert(html.includes('href="/testing"'), 'the testing page is a link')
assert(html.includes('>/testing<'), 'the link keeps the path as its label')

console.log('chat reading ok')
