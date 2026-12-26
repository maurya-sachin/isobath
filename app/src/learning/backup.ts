// Export and import of the learner's progress (reading and flashcards), the only backup there is: no accounts.

import { isValidCard, type Reviews } from '../questions/review.ts'
import type { Progress } from './progressTypes.ts'
import { isShakyList } from './shaky.ts'

export const BACKUP_FORMAT = 'whyfloor-progress'
// Files exported under the site's earlier name still import.
const LEGACY_FORMAT = 'isobath-progress'
const CARD_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/

export interface Backup {
  format: typeof BACKUP_FORMAT
  version: 1
  exportedAt: string
  /** Only the read questions: where you left off is this browser's own, and no HTML is ever taken from a file. */
  progress: { read: string[] }
  reviews: Reviews
  /** Practice questions to come back to. Added within v1: older builds ignore it, older files lack it. */
  shaky: string[]
}

export interface Learning {
  progress: Progress
  reviews: Reviews
  shaky: string[]
}

export function createBackup({ progress, reviews, shaky }: Learning, now: Date): Backup {
  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: now.toISOString(),
    progress: { read: [...progress.read] },
    reviews,
    shaky,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('This file is not valid JSON.')
  }
}

function readIds(progress: unknown): string[] {
  if (!isRecord(progress) || !Array.isArray(progress.read) || !progress.read.every((id) => typeof id === 'string')) {
    throw new Error("The file's reading progress is damaged.")
  }
  return progress.read
}

function readReviews(reviews: unknown): Reviews {
  const valid =
    isRecord(reviews) && Object.entries(reviews).every(([id, card]) => CARD_ID.test(id) && isValidCard(card))
  if (!valid) throw new Error("The file's flashcard history is damaged.")
  return reviews as Reviews
}

function readShaky(shaky: unknown): string[] {
  if (shaky === undefined) return []
  if (!isShakyList(shaky)) throw new Error("The file's shaky questions are damaged.")
  return shaky
}

/** Reads an exported file. Throws with a message for the reader when it isn't a valid progress backup. */
export function parseBackup(text: string): Backup {
  const data = parseJson(text)
  if (!isRecord(data) || (data.format !== BACKUP_FORMAT && data.format !== LEGACY_FORMAT) || data.version !== 1)
    throw new Error('This is not a Whyfloor progress file.')

  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : '',
    progress: { read: readIds(data.progress) },
    reviews: readReviews(data.reviews),
    shaky: readShaky(data.shaky),
  }
}

function reviewedAt(card: Reviews[string]): number {
  return card.last_review == null ? 0 : new Date(card.last_review).getTime() || 0
}

/** Combines an import with what this browser has: read questions are unioned, the last question stays as is, each card keeps its most recent review, and shaky questions are unioned. */
export function mergeBackup(current: Learning, incoming: Backup): Learning {
  const progress: Progress = {
    ...current.progress,
    read: [...new Set([...current.progress.read, ...incoming.progress.read])],
  }

  const merged = new Map(Object.entries(current.reviews))
  for (const [id, card] of Object.entries(incoming.reviews)) {
    const existing = merged.get(id)
    if (!existing || reviewedAt(card) > reviewedAt(existing)) merged.set(id, card)
  }
  const shaky = [...new Set([...current.shaky, ...incoming.shaky])]
  return { progress, reviews: Object.fromEntries(merged), shaky }
}
