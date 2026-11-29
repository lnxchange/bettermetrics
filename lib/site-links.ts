/**
 * The testing page is a path the model is told to name. A bare `/testing`
 * is not a link, so the reader cannot open it. Already-linked paths,
 * code, and longer paths such as `/testing/fixture` are left alone.
 */
export function linkTestingPage(markdown: string) {
  return markdown
    .split(/(```[\s\S]*?```|`[^`\n]*`)/g)
    .map(part => (part.startsWith('`') ? part : linkBareTesting(part)))
    .join('')
}

function linkBareTesting(text: string) {
  return text.replace(
    /(?<!\]\(|\[|\(|[\w/])\/testing(?![\w/])/g,
    '[/testing](/testing)'
  )
}
