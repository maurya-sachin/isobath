// Which examples the question page offers to run (spec 2026-12-26-run-examples-design.md).

import { fencedBlocks } from './examples.ts'
import type { RunnableExample } from '../../src/questions/types.ts'

/** Things a sandboxed worker does not have: module syntax, host functions it lacks, and page or Node globals. */
const NEEDS_MORE = [
  /^[ \t]*(?:import|export)\b/m,
  /\b(?:require|fetch|gc|addEventListener)\s*\(/,
  /\b(?:process|document|window|module|navigator|navigation|location|history)\b/,
  /\b(?:localStorage|sessionStorage|indexedDB|caches|Worker|BroadcastChannel)\b/,
]
/** What the site's security policy blocks in the sandbox: code made from strings, and loading another module. */
const BLOCKED = /\beval\b|\bFunction\s*\(|\bimport\s*\(/
const PRINTS = /\bconsole\.\w+\s*\(/
const OUTPUT = '// →'

/** The expected output is what the reader is guessing, so it is left out of the box. */
function withoutOutput(code: string): string {
  return code
    .split('\n')
    .filter((line) => !line.trimStart().startsWith(OUTPUT))
    .map((line) => (line.includes(OUTPUT) ? line.slice(0, line.indexOf(OUTPUT)).trimEnd() : line))
    .join('\n')
    .trim()
}

export function runnableExamples(markdown: string): RunnableExample[] {
  return fencedBlocks(markdown, 'js').flatMap(({ value, meta }) => {
    const options = meta?.split(/\s+/).filter(Boolean) ?? []
    if (options.some((option) => option !== 'script')) return []
    if (!PRINTS.test(value) || NEEDS_MORE.some((need) => need.test(value)) || BLOCKED.test(value)) return []
    return [{ code: withoutOutput(value), sloppy: options.includes('script') }]
  })
}
