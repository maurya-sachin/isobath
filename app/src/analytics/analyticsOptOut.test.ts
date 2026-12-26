import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deviceOptedOut, setDeviceOptOut } from './analyticsOptOut.ts'

const stored = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  },
})

// One test, in order: the module reads storage once and keeps the answer.
test('an opt-out saved under the old name still counts, and counting again clears both names', () => {
  stored.set('isobath:analytics', 'off')
  assert.equal(deviceOptedOut(), true)

  setDeviceOptOut(false)
  assert.equal(deviceOptedOut(), false)
  assert.equal(stored.size, 0)

  setDeviceOptOut(true)
  assert.deepEqual([...stored], [['whyfloor:analytics', 'off']])
})
