import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { PathStep, RolePath } from '../questions/types.ts'
import { pathStops } from './stops.ts'

const step = (topic: string, over: Partial<PathStep> = {}): PathStep => ({
  topic,
  topicTitle: topic,
  chapter: null,
  chapterTitle: null,
  why: `why ${topic}`,
  ready: true,
  started: true,
  questionCount: 2,
  ...over,
})

const path = (steps: PathStep[]) => ({ slug: 'p', title: 'P', summary: '', start: null, steps }) as unknown as RolePath

test('you are on the first stop with something left to read', () => {
  const stops = pathStops(path([step('a'), step('b'), step('c')]), ['a/x/1', 'a/x/2', 'b/x/1'])
  assert.deepEqual(
    stops.map(({ here, note }) => [here, note]),
    [
      [false, '2 of 2 read'],
      [true, '1 of 2 read'],
      [false, '2 questions'],
    ],
  )
})

test('a stop with nothing to read says so and is never where you are', () => {
  const stops = pathStops(
    path([step('a', { ready: false, started: false }), step('b', { ready: false }), step('c')]),
    [],
  )
  assert.deepEqual(
    stops.map(({ here, note }) => [here, note]),
    [
      [false, 'Coming soon'],
      [false, 'Being written'],
      [true, '2 questions'],
    ],
  )
})
