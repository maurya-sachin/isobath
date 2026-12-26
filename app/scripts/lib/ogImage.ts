// Renders a question card to PNG: satori turns the element tree into SVG, resvg rasterises it.

import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'
import { CARD_HEIGHT, CARD_WIDTH, card, type CardData } from './ogCard.ts'

// Satori renders a variable font at its default instance only, so the cards use the static packages.
const require = createRequire(import.meta.url)
const fontFile = (pkg: string, file: string) =>
  path.join(path.dirname(require.resolve(`${pkg}/package.json`)), 'files', file)

const fonts = await Promise.all(
  [
    {
      name: 'Bricolage Grotesque',
      weight: 700,
      file: fontFile('@fontsource/bricolage-grotesque', 'bricolage-grotesque-latin-700-normal.woff'),
    },
    {
      name: 'Source Sans 3',
      weight: 600,
      file: fontFile('@fontsource/source-sans-3', 'source-sans-3-latin-600-normal.woff'),
    },
  ].map(async ({ name, weight, file }) => ({
    name,
    weight: weight as 600 | 700,
    style: 'normal' as const,
    data: await readFile(file),
  })),
)

/** Rasterises an SVG at the given width. */
export function svgToPng(svg: string, width: number): Uint8Array {
  return new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: false } }).render().asPng()
}

export async function renderCard(data: CardData): Promise<Uint8Array> {
  const svg = await satori(card(data) as Parameters<typeof satori>[0], {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    fonts,
  })
  // Satori draws text as paths, so resvg needs no fonts; skipping the system font scan makes a render about 8x faster.
  return new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng()
}
