import assert from 'node:assert/strict'
import { test } from 'node:test'
import vm from 'node:vm'
import { sandboxDocument, SANDBOX_SCRIPT, workerSource } from './runSandbox.ts'

/** Runs worker source the way a worker would, and returns what it printed once it says it is done. */
function run(code: string, sloppy = false, listeners = new Map<string, (event: unknown) => void>()): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const lines: string[] = []
    const post = (message: { line?: string; done?: boolean }) => {
      if (message.done) resolve(lines)
      else lines.push(message.line!)
    }
    const context: Record<string, unknown> = {
      console: {},
      setTimeout,
      clearTimeout,
      setInterval,
      clearInterval,
      // Node reports a rejection to the process, not to the context, so the tests raise the worker's event themselves.
      addEventListener: (name: string, listener: (event: unknown) => void) => listeners.set(name, listener),
      postMessage: post,
      queueMicrotask,
    }
    context.self = context
    try {
      vm.runInNewContext(workerSource(code, sloppy), context)
    } catch (error) {
      reject(new Error(String((error as Error).message)))
    }
  })
}

test('prints values much as Node does', async () => {
  const lines = await run("console.log('a', 1, [1, 'b'], { x: 1n }, null, undefined)")
  assert.deepEqual(lines, ["a 1 [ 1, 'b' ] { x: 1n } null undefined"])
})

test('quotes and escapes keys and strings as Node does', async () => {
  const code = String.raw`console.log({ a: 'l\n', 'b.c': "it's", _d$: ['q\'"'] })`
  assert.deepEqual(await run(code), [
    String.raw`{ a: 'l\n', 'b.c': "it's", '_d$': [ ` + '`' + String.raw`q'"` + '`' + ' ] }',
  ])
})

test('lists the named properties of a list after its items, and hides what a promise holds', async () => {
  const code = 'const a = new Uint8Array(1); a.name = "n"; console.log(a, Promise.resolve(1), { then() {} })'
  assert.deepEqual(await run(code), [
    "Uint8Array(1) [ 0, name: 'n' ] Promise { <state hidden> } { then: [Function: then] }",
  ])
})

test('waits for timers before saying it is done', async () => {
  const code = "for (let i = 0; i < 2; i++) setTimeout(() => console.log(i), 30); console.log('now')"
  assert.deepEqual(await run(code), ['now', '0', '1'])
})

test('waits for an interval until it is cleared', async () => {
  const code = 'let n = 0; const id = setInterval(() => { console.log(++n); if (n === 3) clearInterval(id) }, 100)'
  assert.deepEqual(await run(code), ['1', '2', '3'])
})

test('prints a rejection nothing handled', async () => {
  const listeners = new Map<string, (event: unknown) => void>()
  const done = run('setTimeout(() => {}, 30)', false, listeners)
  let prevented = false
  listeners.get('unhandledrejection')?.({ reason: 'no', preventDefault: () => (prevented = true) })
  assert.deepEqual(await done, ['Uncaught (in promise) no'])
  assert.equal(prevented, true)
})

test('runs await, and strict mode unless the example is a sloppy script', async () => {
  assert.deepEqual(await run('const x = await Promise.resolve(2); console.log(x)'), ['2'])
  await assert.rejects(run('undeclared = 1'), /undeclared/)
  assert.deepEqual(await run('undeclared = 1; console.log(undeclared)', true), ['1'])
})

test('the frame has no network and no eval', () => {
  const html = sandboxDocument()
  assert.ok(html.includes("default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:\""))
  assert.ok(!html.includes('connect-src') && !html.includes('unsafe-eval'))
  assert.ok(!SANDBOX_SCRIPT.includes('</script'))
})

test('the frame takes code only from its parent and stops a worker that prints too much', () => {
  const sent: { done?: boolean; note?: string; line?: string; ready?: boolean }[] = []
  const parent = { postMessage: (message: (typeof sent)[number]) => sent.push(message) }
  let listener: (event: unknown) => void = () => {}
  let worker: { onmessage?: (message: unknown) => void; stopped?: boolean } | undefined
  class FakeWorker {
    stopped = false
    constructor() {
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      worker = this
    }
    terminate() {
      this.stopped = true
    }
  }
  vm.runInNewContext(SANDBOX_SCRIPT, {
    parent,
    addEventListener: (_: string, handler: typeof listener) => (listener = handler),
    Worker: FakeWorker,
    Blob,
    URL: { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} },
    setTimeout: () => 0,
    clearTimeout: () => {},
  })
  listener({ source: {}, data: { source: 'x' } })
  assert.equal(worker, undefined)
  listener({ source: parent, data: { source: 'x' } })
  for (let i = 0; i < 200; i++) worker!.onmessage!({ data: { line: 'y' } })
  assert.equal(worker!.stopped, true)
  assert.equal(JSON.stringify(sent.at(-1)), JSON.stringify({ done: true, note: 'Stopped after 200 lines.' }))
})
