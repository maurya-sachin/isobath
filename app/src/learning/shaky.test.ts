import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createShakyList, parseShaky, selectShaky, SHAKY_PER_SESSION, updateShaky } from './shaky.ts'

test('a missed question is added once, at the back; a known one is removed', () => {
  assert.deepEqual(updateShaky([], 'js/a/one', false), ['js/a/one'])
  assert.deepEqual(updateShaky(['js/a/one', 'js/a/two'], 'js/a/one', false), ['js/a/two', 'js/a/one'])
  assert.deepEqual(updateShaky(['js/a/one', 'js/a/two'], 'js/a/one', true), ['js/a/two'])
  assert.deepEqual(updateShaky(['js/a/two'], 'js/a/one', true), ['js/a/two'])
})

test('a stored list that is missing or damaged counts as empty', () => {
  assert.deepEqual(parseShaky('["js/a/one"]'), ['js/a/one'])
  for (const raw of [null, '', 'not json', '{}', '[1]', '["../x/y"]', '["js/a"]', '["<img>"]'])
    assert.deepEqual(parseShaky(raw), [])
})

test('one bad entry does not cost the rest of the stored list', () => {
  assert.deepEqual(parseShaky('["js/a/one",5,"../x/y","js/a/two"]'), ['js/a/one', 'js/a/two'])
})

/** Storage shared by two tabs, which can be switched off or filled up. */
function fakeStorage() {
  const values = new Map<string, string>()
  const state = { blocked: false, full: false }
  const check = (failing: boolean) => {
    if (failing) throw new Error('storage unavailable')
  }
  return {
    state,
    getItem(key: string) {
      check(state.blocked)
      return values.get(key) ?? null
    },
    setItem(key: string, value: string) {
      check(state.blocked || state.full)
      values.set(key, value)
    },
  }
}

test('a tab sees what another tab stored, without being told', () => {
  const storage = fakeStorage()
  const one = createShakyList(() => storage)
  const two = createShakyList(() => storage)
  assert.equal(one.record('js/a/one', false), true)
  two.record('js/a/two', false)
  one.record('js/a/three', false)
  assert.deepEqual(two.load(), ['js/a/one', 'js/a/two', 'js/a/three'])
  assert.equal(two.load(), two.load(), 'an unchanged value keeps its identity, as useSyncExternalStore needs')
})

test('a full or blocked storage keeps the list for this visit', () => {
  const storage = fakeStorage()
  const list = createShakyList(() => storage)
  list.record('js/a/one', false)
  storage.state.full = true
  assert.equal(list.record('js/a/two', false), false)
  assert.deepEqual(list.load(), ['js/a/one', 'js/a/two'])
  storage.state.full = false
  assert.equal(list.record('js/a/three', false), true)
  assert.deepEqual(createShakyList(() => storage).load(), ['js/a/one', 'js/a/two', 'js/a/three'])

  const blocked = createShakyList(() => {
    throw new Error('blocked')
  })
  assert.equal(blocked.record('js/a/one', false), false)
  assert.deepEqual(blocked.load(), ['js/a/one'])
})

const topic = (...questions: [string, boolean][]) => ({
  chapters: [{ questions: questions.map(([id, hasPage]) => ({ id, hasPage })) }],
})

test('a session takes readable questions in saved order and reports only the removed ones as gone', () => {
  const topics = new Map([
    ['js', topic(['js/a/one', true], ['js/a/two', true], ['js/a/planned', false])],
    ['removed', null],
  ])
  const ids = ['js/a/two', 'js/a/gone', 'js/a/planned', 'removed/a/b', 'js/a/one']
  assert.deepEqual(selectShaky(ids, topics, SHAKY_PER_SESSION), {
    ids: ['js/a/two', 'js/a/one'],
    gone: ['js/a/gone', 'removed/a/b'],
  })
})

test('a session stops at the limit', () => {
  const ids = Array.from({ length: SHAKY_PER_SESSION + 5 }, (_, index) => `js/a/q-${index}`)
  const topics = new Map([['js', topic(...ids.map((id): [string, boolean] => [id, true]))]])
  assert.deepEqual(selectShaky(ids, topics, SHAKY_PER_SESSION).ids, ids.slice(0, 20))
})
