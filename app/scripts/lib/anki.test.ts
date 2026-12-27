import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Flashcard } from '../../src/questions/types.ts'
import { ankiDeck } from './anki.ts'

const card = (overrides: Partial<Flashcard> = {}): Flashcard => ({
  id: 'javascript/engine-vs-host',
  topic: 'javascript',
  frontHtml: 'Which layer defines <code>setTimeout</code>?',
  backHtml: 'The host.',
  question: 'javascript/how-javascript-runs/ecmascript-engine-host',
  ...overrides,
})

const lines = (text: string) => text.trimEnd().split('\n')

test('starts with the import headers Anki documents', () => {
  assert.deepEqual(lines(ankiDeck('JavaScript', [card()])).slice(0, 6), [
    '#separator:tab',
    '#html:true',
    '#notetype:Basic',
    '#deck:Whyfloor::JavaScript',
    '#tags column:3',
    '#guid column:4',
  ])
})

test('writes one tab-separated row per card: front, back with a source link, chapter tag, GUID', () => {
  const [row] = lines(ankiDeck('JavaScript', [card()])).slice(6)
  assert.deepEqual(row.split('\t'), [
    '"Which layer defines <code>setTimeout</code>?"',
    '"The host.<br><a href=""https://learn.sachinmaurya.com/javascript/how-javascript-runs/ecmascript-engine-host"">Read the full question</a>"',
    '"Whyfloor::javascript::how-javascript-runs"',
    '"javascript/engine-vs-host"',
  ])
})

test('escapes quotes so a field cannot end early', () => {
  const [row] = lines(ankiDeck('JavaScript', [card({ frontHtml: 'Say "hi"' })])).slice(6)
  assert.equal(row.split('\t')[0], '"Say ""hi"""')
})

const guids = (cards: Flashcard[]) =>
  lines(ankiDeck('JavaScript', cards))
    .slice(6)
    .map((row) => row.split('\t')[3])

test('a GUID follows its card through reordering and text edits, and never names the site', () => {
  const first = card()
  const second = card({ id: 'javascript/microtasks' })
  assert.deepEqual(guids([second, first]), guids([first, second]).reverse())
  const edited = card({ frontHtml: 'Reworded?', backHtml: 'Also reworded.', question: 'javascript/other/question' })
  assert.deepEqual(guids([edited]), guids([first]))
  assert.equal(guids([first, second]).join().includes('Whyfloor'), false)
})

test('the file for an old import has no GUID, so Anki matches its notes on the front, under the old names', () => {
  const text = lines(ankiDeck('JavaScript', [card()], { forOldImport: true }))
  assert.deepEqual(text.slice(0, 5), [
    '#separator:tab',
    '#html:true',
    '#notetype:Basic',
    '#deck:isobath::JavaScript',
    '#tags column:3',
  ])
  const columns = text[5].split('\t')
  assert.equal(columns.length, 3)
  assert.equal(columns[0], '"Which layer defines <code>setTimeout</code>?"')
  assert.equal(columns[2], '"isobath::javascript::how-javascript-runs"')
})
