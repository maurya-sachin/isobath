// Which examples the question page offers to run (spec 2026-12-26-run-examples-design.md).

import { fencedBlocks } from './examples.ts'
import type { RunnableExample } from '../../src/questions/types.ts'

/** Things a sandboxed worker does not have. */
const NEEDS_MORE =
  /^\s*(?:import|export)\b|\b(?:require|fetch|gc|addEventListener)\s*\(|\b(?:process|document|window|module|navigator|navigation|location|history|localStorage|sessionStorage|indexedDB|caches|Worker|BroadcastChannel)\b/m
/** What the site's security policy blocks in the sandbox: code made from strings, and loading another module. */
const BLOCKED = /\beval\b|\bFunction\s*\(|\bimport\s*\(/
const PRINTS = /\bconsole\.\w+\s*\(/
/** The expected output is what the reader is guessing, so it is left out of the box. */
const OUTPUT = /^\s*\/\/ →.*\n?|[ \t]*\/\/ →.*$/gm

export function runnableExamples(markdown: string): RunnableExample[] {
  return fencedBlocks(markdown, 'js').flatMap(({ value, meta }) => {
    const options = meta?.split(/\s+/).filter(Boolean) ?? []
    if (options.some((option) => option !== 'script')) return []
    if (!PRINTS.test(value) || NEEDS_MORE.test(value) || BLOCKED.test(value)) return []
    return [{ code: value.replace(OUTPUT, '').trim(), sloppy: options.includes('script') }]
  })
}
