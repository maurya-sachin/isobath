import assert from 'node:assert/strict'
import { test } from 'node:test'
import { floorStep, followUpAnswered, followUpShown, linkedPart, nextLabel, revealedId } from './thread.ts'

test('one button walks the thread from the first answer to the floor', () => {
  const labels = Array.from({ length: floorStep(2) + 1 }, (_, step) => nextLabel(step, 2))
  assert.deepEqual(labels, [
    'Check my answer',
    'Now ask why',
    'Try the follow-up',
    'Check my answer',
    'Next follow-up',
    'Check my answer',
    null,
  ])
})

test('without follow-ups the floor comes after the why', () => {
  assert.equal(floorStep(0), 2)
  assert.equal(nextLabel(2, 0), null)
})

test('a follow-up shows its question before its answer', () => {
  assert.ok(followUpShown(3, 0) && !followUpAnswered(3, 0))
  assert.ok(followUpAnswered(4, 0) && !followUpShown(4, 1))
  assert.ok(followUpShown(5, 1))
})

test('focus goes to what the press revealed', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(revealedId), [
    null,
    'tldr',
    'answer',
    'follow-up-0',
    'follow-up-0-answer',
    'follow-up-1',
  ])
})

test('a link to a part names what to open, and the skip link does not', () => {
  assert.equal(linkedPart('#pitfalls'), 'pitfalls')
  for (const hash of ['', '#', '#main']) assert.equal(linkedPart(hash), null)
})
