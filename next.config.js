/** @type {import('next').NextConfig} */
const path = require('path')
const { RetiredRoutes } = require('./scripts/retired-routes')
const treatiseRedirects = require('./lib/treatise-legacy-redirects.json')

module.exports = {
  reactStrictMode: true,
  experimental: {
    serverActions: true,
    outputFileTracingIncludes: {
      '/terms': ['./content/legal/**/*'],
      '/privacy': ['./content/legal/**/*']
    }
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.githubusercontent.com'
      }
    ]
  },
  async rewrites() {
    // The CRM is a static app. Real Next admin pages (articles, inbox, users,
    // documents) are matched first. Anything else under /admin is the CRM.
    return {
      fallback: [
        { source: '/admin', destination: '/crm/index.html' },
        { source: '/admin/:path*', destination: '/crm/index.html' }
      ]
    }
  },
  async redirects() {
    // Pages retired in the site refocus. The theory now lives on /theory, the
    // self-diagnosis on the home page, and the research programme on /about.
    // Domain-specific questions are answered by the chat.
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.usebettermetrics.com' }],
        destination: 'https://aimtheory.org/:path*',
        permanent: true
      },
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'usebettermetrics.com' }],
        destination: 'https://aimtheory.org/:path*',
        permanent: true
      },
      {
        // The production alias on vercel.app duplicates the canonical host.
        source: '/:path*',
        has: [{ type: 'host', value: 'bettermetrics.vercel.app' }],
        destination: 'https://aimtheory.org/:path*',
        permanent: true
      },
      // An old article copy of Treatise Chapter 2, which is served at /glossary.
      // Also skipped in app/sitemap.xml/route.ts.
      { source: '/articles/260106-chapter-2', destination: '/glossary', permanent: true },
      // Bare chapter numbers keep the meaning they had before 261123.
      // The pairs are written out in lib/treatise-legacy-redirects.json.
      // Next keeps the query string. The fragment stays in the browser.
      ...treatiseRedirects.map(([source, destination]) => ({
        source,
        destination,
        permanent: true,
        statusCode: 301
      })),
      // The retired premises page, and the Chapter 2 headings retired with it.
      // Numbered fragments are handled on /architecture.
      ...RetiredRoutes.all(),
      { source: '/research', destination: '/theory#applications', permanent: true },
      { source: '/research/definitions', destination: '/theory', permanent: true },
      { source: '/research/theories', destination: '/theory', permanent: true },
      { source: '/research/methodology', destination: '/theory', permanent: true },
      { source: '/research/economics', destination: '/theory#applications', permanent: true },
      { source: '/research/psychology', destination: '/theory#applications', permanent: true },
      { source: '/research/law', destination: '/theory#applications', permanent: true },
      { source: '/research/organizations', destination: '/theory#applications', permanent: true },
      { source: '/research/health-policy', destination: '/theory#applications', permanent: true },
      { source: '/research/marketing', destination: '/theory#applications', permanent: true },
      { source: '/research/education', destination: '/theory#applications', permanent: true },
      { source: '/research/hypothesis', destination: '/about#research', permanent: true },
      { source: '/research-resources', destination: '/about#research', permanent: true },
      { source: '/understand-your-motivations', destination: '/#diagnostic', permanent: true },
      { source: '/understand-yourself', destination: '/#diagnostic', permanent: true },
      { source: '/accept-terms', destination: '/', permanent: false }
    ]
  },
  webpack: (config, { nextRuntime }) => {
    // The edge chat page resolves the browser build, which reads `document`
    // while the module loads. The server build renders a plain textarea.
    if (nextRuntime === 'edge') {
      config.resolve.alias['react-textarea-autosize'] = path.join(
        __dirname,
        'node_modules/react-textarea-autosize/dist/react-textarea-autosize.esm.js'
      )
    }
    return config
  }
}
