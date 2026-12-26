import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnableExamples } from './runnable.ts'

const fence = (meta: string, code: string) => ['```js' + meta, code, '```'].join('\n')

test('offers plain examples that print, without their expected output', () => {
  const markdown = fence('', 'const a = 1 // → not this\nconsole.log(a) // → 1\n// → 1')
  assert.deepEqual(runnableExamples(markdown), [{ code: 'const a = 1\nconsole.log(a)', sloppy: false }])
})

test('marks a sloppy script', () => {
  assert.equal(runnableExamples(fence(' script', 'console.log(this)'))[0].sloppy, true)
})

test('leaves out what a worker cannot run', () => {
  for (const [meta, code] of [
    [' no-run', 'console.log(1)'],
    [' node=--expose-gc', 'console.log(1)'],
    ['', "import x from 'y'\nconsole.log(x)"],
    ['', 'console.log(process.version)'],
    ['', "document.body.append('a'); console.log(1)"],
    ['', 'const quiet = 1'],
  ])
    assert.deepEqual(runnableExamples(fence(meta, code)), [], code)
})
