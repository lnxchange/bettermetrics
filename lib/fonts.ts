import localFont from 'next/font/local'

// Fonts are kept in the repository, not fetched from Google, so a build never
// waits on another server. Both are under the SIL Open Font License.

/** Text, buttons and notes. */
export const fontSans = localFont({
  src: [
    { path: '../app/fonts/ibm-plex-sans.woff2', weight: '400 700', style: 'normal' },
    { path: '../app/fonts/ibm-plex-sans-italic.woff2', weight: '400 700', style: 'italic' }
  ],
  variable: '--font-sans',
  display: 'swap',
  fallback: ['Helvetica Neue', 'Arial', 'sans-serif']
})

/** Titles. */
export const fontHeading = localFont({
  src: [
    { path: '../app/fonts/proza-libre-600.woff2', weight: '600', style: 'normal' },
    { path: '../app/fonts/proza-libre-700.woff2', weight: '700', style: 'normal' }
  ],
  variable: '--font-heading',
  display: 'swap',
  fallback: ['Trebuchet MS', 'sans-serif']
})
