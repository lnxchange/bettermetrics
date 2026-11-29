/**
 * A sideways flowchart is one long line. Fitted to a phone, the labels
 * shrink until they cannot be read. Top to bottom keeps the same nodes
 * and arrows, and the figure can use the width of the screen.
 */
export function readDown(chart: string) {
  return chart
    .replace(
      /^(\s*(?:flowchart|graph)\s+)(?:LR|RL)(\s*(?:%%.*)?)?$/gim,
      '$1TD$2'
    )
    .replace(/^(\s*direction\s+)(?:LR|RL)(\s*(?:%%.*)?)?$/gim, '$1TD$2')
}

/**
 * Scale a diagram to the width of the stage. A tall figure scrolls.
 * Shrinking it to the screen height is what made a sideways chart illegible.
 * The cap keeps a narrow figure from being blown up on a wide screen.
 */
export function diagramFitScale(stageWidth: number, diagramWidth: number) {
  if (stageWidth <= 0 || diagramWidth <= 0) return 1
  return Math.min(Math.max(stageWidth - 32, 0) / diagramWidth, 1.5)
}
