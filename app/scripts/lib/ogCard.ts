// The element tree of a question's social card (1200×630), for satori. Plain `{ type, props }` objects:
// scripts run on Node's native TypeScript, which has no JSX. Colours come from the light palette (R23).

import { WORDMARK_FLOOR, WORDMARK_LETTERS, WORDMARK_VIEW_BOX } from '../../src/geometry/wordmark.ts'
import { AUTHOR } from '../../src/lib/site.ts'
import { hex } from '../../src/theme/palette.ts'

export const CARD_WIDTH = 1200
export const CARD_HEIGHT = 630

const BACKGROUND = hex('light', 'background')
const FOREGROUND = hex('light', 'foreground')
const MUTED = hex('light', 'mutedForeground')
const ACCENT = hex('light', 'link')
/** The three depth colours, shallow to deep; satori has no `oklch()`, so the palette converts it to hex. */
const DEPTH_STOPS = (['depth1', 'depth2', 'depth3'] as const).map((token) => hex('light', token))

const PADDING = 72
const BAR_WIDTH = 210
const TEXT_WIDTH = 760
const LONG_TITLE_LENGTH = 70

export interface CardData {
  /** The line above the title: where the page sits, or what it is. */
  kicker: string
  title: string
  /** A short label at the foot of the card, after the author; empty for none. */
  note: string
}

interface Element {
  type: string
  props: Record<string, unknown>
}

const element = (
  type: string,
  style: Record<string, unknown>,
  children?: unknown,
  props: Record<string, unknown> = {},
): Element => ({
  type,
  props: { ...props, style, children },
})

/** Three depth bars, shallow to deep: the mark of the site, on the right of every card. */
function depthBars(): Element[] {
  return DEPTH_STOPS.map((colour, index) =>
    element('div', {
      position: 'absolute',
      right: PADDING,
      top: 150 + index * 120,
      width: BAR_WIDTH - index * 40,
      height: 86,
      borderRadius: 10,
      background: colour,
    }),
  )
}

/** The wordmark as an SVG data URI: the letters in text colour, the floor in the accent. */
function wordmark(): string {
  const letters = WORDMARK_LETTERS.map(([x, d]) => `<path transform="translate(${x} 0)" d="${d}"/>`).join('')
  const { x, y, width, height, rx } = WORDMARK_FLOOR
  const floor = `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${rx}" fill="${ACCENT}"/>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${WORDMARK_VIEW_BOX}"><g transform="scale(1 -1)" fill="${FOREGROUND}">${letters}${floor}</g></svg>`
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

export function card(data: CardData): Element {
  const titleSize = data.title.length > LONG_TITLE_LENGTH ? 52 : 64
  return element(
    'div',
    { display: 'flex', width: CARD_WIDTH, height: CARD_HEIGHT, background: BACKGROUND, position: 'relative' },
    [
      ...depthBars(),
      element(
        'div',
        {
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          padding: PADDING,
        },
        [
          element('div', { display: 'flex', flexDirection: 'column', width: TEXT_WIDTH }, [
            element('div', { fontFamily: 'Source Sans 3', fontWeight: 600, fontSize: 28, color: ACCENT }, data.kicker),
            element(
              'div',
              {
                fontFamily: 'Bricolage Grotesque',
                fontWeight: 700,
                fontSize: titleSize,
                lineHeight: 1.15,
                color: FOREGROUND,
                marginTop: 28,
              },
              data.title,
            ),
          ]),
          element(
            'div',
            {
              display: 'flex',
              alignItems: 'center',
              fontFamily: 'Source Sans 3',
              fontWeight: 600,
              fontSize: 30,
              color: MUTED,
            },
            [
              element('img', { width: 186, height: 50 }, undefined, { src: wordmark(), width: 186, height: 50 }),
              element('div', { marginLeft: 20 }, `by ${AUTHOR}`),
              ...(data.note ? [element('div', { marginLeft: 20 }, `· ${data.note}`)] : []),
            ],
          ),
        ],
      ),
    ],
  )
}
