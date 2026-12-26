// The favicon and the touch icon, drawn from the palette (R23): a question mark standing on its floor.

import { MARK_FLOOR, MARK_QUESTION, MARK_RADIUS, MARK_STROKE_WIDTH, MARK_VIEW_BOX } from '../geometry/mark.ts'
import { hex } from './palette.ts'

function mark(tile: string, ink: string, radius: number): string {
  const { x, y, width, height, rx } = MARK_FLOOR
  return `<rect width="64" height="64" rx="${radius}" fill="${tile}"/>
  <path d="${MARK_QUESTION}" fill="none" stroke="${ink}" stroke-width="${MARK_STROKE_WIDTH}" stroke-linecap="round"/>
  <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${rx}" fill="${ink}"/>`
}

/** The accent tile; it reads on light and dark tab bars alike. */
export function faviconSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MARK_VIEW_BOX}">
  ${mark(hex('light', 'link'), hex('light', 'onAccent'), MARK_RADIUS)}
</svg>
`
}

/** For iOS home screens, which round the corners themselves. */
export function touchIconSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MARK_VIEW_BOX}" width="180" height="180">
  ${mark(hex('light', 'link'), hex('light', 'onAccent'), 0)}
</svg>
`
}
