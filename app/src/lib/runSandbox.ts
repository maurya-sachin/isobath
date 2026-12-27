// "Guess the output, then run it" (spec 2026-12-26-run-examples-design.md). The reader's code runs in a worker inside
// a sandboxed frame with no origin and no network. These are the two scripts that do it, as text; csp.ts allows the
// frame's by hash. Pure, so the build and the Node tests can read it.

export const RUN_LIMIT_MS = 2000
export const RUN_LINE_LIMIT = 200

/**
 * Runs first in the worker: `console` posts each line, and the run is over once no timer is waiting.
 * Kept free of backticks and `${`, so it can sit in a template string.
 */
export const WORKER_PRELUDE = `
(function () {
  var send = self.postMessage.bind(self)
  var ESCAPES = { '\\\\': '\\\\\\\\', '\\n': '\\\\n', '\\t': '\\\\t', '\\r': '\\\\r', '\\b': '\\\\b', '\\f': '\\\\f' }
  // A string inside a list or object, quoted and escaped as Node shows it.
  var quote = function (text) {
    var mark = "'"
    if (text.indexOf("'") > -1) mark = text.indexOf('"') < 0 ? '"' : text.indexOf('\\x60') < 0 ? '\\x60' : "'"
    var body = text.replace(/[\\\\\\x00-\\x1f]/g, function (c) {
      return ESCAPES[c] || '\\\\x' + (c.charCodeAt(0) + 256).toString(16).slice(1).toUpperCase()
    })
    return mark + (mark === "'" ? body.replace(/'/g, "\\\\'") : body) + mark
  }
  var pair = function (value, key, depth) {
    var name = typeof key === 'symbol' || /^[A-Za-z_][A-Za-z_0-9]*$/.test(key) ? String(key) : quote(key)
    return name + ': ' + show(value[key], depth + 1)
  }
  var items = function (list, depth) {
    var out = [], holes = 0
    var flush = function () {
      if (holes) out.push('<' + holes + ' empty item' + (holes > 1 ? 's' : '') + '>')
      holes = 0
    }
    for (var i = 0; i < list.length && i < 100; i++) {
      if (!(i in list)) holes++
      else { flush(); out.push(show(list[i], depth + 1)) }
    }
    flush()
    // A list can carry named properties of its own; those come after the items.
    Object.keys(list).forEach(function (key) {
      if (!/^(0|[1-9][0-9]*)$/.test(key)) out.push(pair(list, key, depth))
    })
    return out.length ? '[ ' + out.join(', ') + ' ]' : '[]'
  }
  var fields = function (value, depth) {
    var keys = Object.keys(value).concat(Object.getOwnPropertySymbols(value).filter(function (s) {
      return Object.prototype.propertyIsEnumerable.call(value, s)
    }))
    var proto = Object.getPrototypeOf(value)
    var kind = proto === null ? '[Object: null prototype]' : (proto.constructor && proto.constructor.name) || 'Object'
    var body = keys.length ? '{ ' + keys.map(function (k) { return pair(value, k, depth) }).join(', ') + ' }' : '{}'
    return kind === 'Object' ? body : kind + ' ' + body
  }
  var show = function (value, depth) {
    if (typeof value === 'string') return depth ? quote(value) : value
    if (typeof value === 'number') return Object.is(value, -0) ? '-0' : String(value)
    if (typeof value === 'bigint') return value + 'n'
    if (typeof value === 'function') return '[Function: ' + (value.name || 'anonymous') + ']'
    if (typeof value === 'symbol' || value === null || typeof value !== 'object') return String(value)
    if (value instanceof Error) return value.name + ': ' + value.message
    if (depth > 2) return Array.isArray(value) ? '[Array]' : '[Object]'
    if (Array.isArray(value)) return items(value, depth)
    var inside = function (parts) { return parts.length ? '{ ' + parts.join(', ') + ' }' : '{}' }
    if (value instanceof Set)
      return 'Set(' + value.size + ') ' + inside(Array.from(value, function (v) { return show(v, depth + 1) }))
    if (value instanceof Map)
      return 'Map(' + value.size + ') ' + inside(Array.from(value, function (e) { return show(e[0], depth + 1) + ' => ' + show(e[1], depth + 1) }))
    if (ArrayBuffer.isView(value) && value.length !== undefined)
      return value.constructor.name + '(' + value.length + ') ' + items(value, depth)
    // Node prints whether a promise has settled; a page cannot read that.
    if (value instanceof Promise) return 'Promise { <state hidden> }'
    return fields(value, depth)
  }
  var print = function () {
    send({ line: Array.prototype.map.call(arguments, function (v) { return show(v, 0) }).join(' ').slice(0, 500) })
  }
  console.log = console.info = console.warn = console.error = console.debug = print
  var later = self.setTimeout.bind(self)
  var cancel = self.clearTimeout.bind(self)
  var waiting = new Set()
  self.setTimeout = function (fn, ms) {
    var args = Array.prototype.slice.call(arguments, 2)
    var id = later(function () { waiting.delete(id); fn.apply(self, args) }, ms)
    waiting.add(id)
    return id
  }
  var repeat = self.setInterval.bind(self)
  self.setInterval = function () {
    var id = repeat.apply(self, arguments)
    waiting.add(id)
    return id
  }
  // Timeouts and intervals share their ids, and either call clears either.
  self.clearTimeout = self.clearInterval = function (id) { waiting.delete(id); cancel(id) }
  self.addEventListener('unhandledrejection', function (event) {
    event.preventDefault()
    print('Uncaught (in promise)', event.reason)
  })
  var quiet = 0
  var check = function () {
    quiet = waiting.size ? 0 : quiet + 1
    if (quiet > 2) send({ done: true })
    else later(check, 40)
  }
  later(check, 40)
})();
`

/** The frame's only script: starts a worker for the code it is sent, passes its lines up, and stops it in time. */
export const SANDBOX_SCRIPT = `
addEventListener('message', function (event) {
  if (event.source !== parent) return
  var url = URL.createObjectURL(new Blob([event.data.source], { type: 'text/javascript' }))
  var worker, timer, lines = 0
  var end = function (note) {
    clearTimeout(timer)
    if (worker) worker.terminate()
    URL.revokeObjectURL(url)
    parent.postMessage({ done: true, note: note }, '*')
  }
  try { worker = new Worker(url) } catch (error) { end('Code cannot run in this browser.'); return }
  timer = setTimeout(function () { end('Stopped after ${RUN_LIMIT_MS / 1000} seconds.') }, ${RUN_LIMIT_MS})
  worker.onmessage = function (message) {
    var data = message.data || {}
    if (data.done) return end()
    if (typeof data.line !== 'string') return
    parent.postMessage({ line: data.line }, '*')
    if (++lines >= ${RUN_LINE_LIMIT}) end('Stopped after ${RUN_LINE_LIMIT} lines.')
  }
  // Firefox sends no message when the code does not parse.
  worker.onerror = function (error) { error.preventDefault(); end(error.message || 'This code has an error, so it did not run.') }
})
parent.postMessage({ ready: true }, '*')
`

/** What the worker is given. Code is strict unless the example is a sloppy script; `await` needs an async wrapper. */
export function workerSource(code: string, sloppy: boolean): string {
  // Wrapped like a module's own scope, so `this` at the top is undefined; a sloppy script runs as it stands.
  const wrapped = /\bawait\b/.test(code)
    ? `;(async function () {\n${code}\n})().catch((error) => console.error(error))`
    : `;(function () {\n${code}\n})()`
  const body = sloppy ? code : wrapped
  return `${sloppy ? '' : "'use strict';"}${WORKER_PRELUDE}\n${body}`
}

/**
 * The frame's document. Its policy takes away the network; which inline script may run is decided by the page's
 * policy, which the frame inherits and which allows this one by hash (csp.ts). Both apply.
 */
export function sandboxDocument(): string {
  const policy = "default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:"
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><script>${SANDBOX_SCRIPT}</script>`
}
