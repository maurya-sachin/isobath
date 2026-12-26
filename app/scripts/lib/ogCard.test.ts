import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CARD_HEIGHT, CARD_WIDTH, card, type CardData } from './ogCard.ts'
import { renderCard } from './ogImage.ts'

const sample: CardData = {
  kicker: 'JavaScript · Numbers and BigInt',
  title: 'Why does 0.1 + 0.2 not equal 0.3?',
  note: 'medium',
}

const textOf = (node: unknown): string => {
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(textOf).join('|')
  const children = (node as { props?: { children?: unknown } } | null)?.props?.children
  return children === undefined ? '' : textOf(children)
}

test('the card shows the title, its kicker, the wordmark, the author and the note', () => {
  const text = textOf(card(sample))
  for (const expected of [sample.title, sample.kicker, 'Sachin Maurya', 'medium'])
    assert.ok(text.includes(expected), expected)
  // The site name is drawn, as the wordmark image.
  assert.match(JSON.stringify(card(sample)), /data:image\/svg\+xml;base64,/)
})

test('leaves out the note line when there is none', () => {
  assert.ok(!textOf(card({ ...sample, note: '' })).includes('·  '))
  assert.ok(!textOf(card({ ...sample, note: '' })).endsWith('|· '))
})

test('renders a PNG of the card size', async () => {
  const png = Buffer.from(await renderCard(sample))
  assert.deepEqual([...png.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47])
  assert.equal(png.readUInt32BE(16), CARD_WIDTH)
  assert.equal(png.readUInt32BE(20), CARD_HEIGHT)
})

test('a title that is too long for the large size gets a smaller one', () => {
  const fontSize = (title: string) =>
    JSON.stringify(card({ ...sample, title })).match(
      /"fontFamily":"Bricolage Grotesque","fontWeight":700,"fontSize":(\d+)/,
    )?.[1]
  assert.equal(fontSize('Short'), '64')
  assert.equal(fontSize('x'.repeat(100)), '52')
})
