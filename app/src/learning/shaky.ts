// Questions the learner marked "Missed it" in practice, to come back to. Ids only, the longest-waiting first.
// The storage is passed in, and shakyStore.ts supplies the browser's, so the Node tests can compile this file.

/** Questions per session, so a long list comes back a sitting at a time. */
export const SHAKY_PER_SESSION = 20

const QUESTION_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){2}$/

/** Ids are used to build links and data requests, so nothing but a `<topic>/<chapter>/<question>` id is accepted. */
function isShakyId(value: unknown): value is string {
  return typeof value === 'string' && QUESTION_ID.test(value)
}

/** Strict, for backup files: one bad entry rejects the list. */
export function isShakyList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isShakyId)
}

/** Reads the stored list, dropping bad entries; anything unreadable counts as none. */
export function parseShaky(raw: string | null): string[] {
  try {
    const data: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(data) ? data.filter(isShakyId) : []
  } catch {
    return []
  }
}

/** A missed question goes to the back of the queue; a known one leaves it. */
export function updateShaky(list: readonly string[], id: string, knew: boolean): string[] {
  const rest = list.filter((other) => other !== id)
  return knew ? rest : [...rest, id]
}

interface Outline {
  chapters: { questions: { id: string; hasPage: boolean }[] }[]
}

/**
 * Which saved questions make a session: the first `limit` with a page, in saved order. `gone` are those their topic
 * (`null` when the site no longer has it) does not list at all. A planned question is neither: it may come back.
 */
export function selectShaky(
  saved: readonly string[],
  topics: ReadonlyMap<string, Outline | null>,
  limit: number,
): { ids: string[]; gone: string[] } {
  const listed = new Map(
    [...topics.values()]
      .flatMap((topic) => topic?.chapters.flatMap((chapter) => chapter.questions) ?? [])
      .map((question) => [question.id, question.hasPage]),
  )
  return {
    ids: saved.filter((id) => listed.get(id)).slice(0, limit),
    gone: saved.filter((id) => !listed.has(id)),
  }
}

export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

const STORAGE_KEY = 'practice-shaky'

/**
 * The stored list. Every read goes to storage, so another tab's answers are never overwritten; the copy in memory is
 * used only when storage is blocked or the last write failed. `storage` may throw, as `localStorage` does when blocked.
 */
export function createShakyList(storage: () => KeyValueStorage) {
  let raw: string | null = null
  let ids: string[] = []
  let unsaved: string[] | undefined

  function load(): string[] {
    if (unsaved) return unsaved
    try {
      const stored = storage().getItem(STORAGE_KEY)
      // Parsed only on a change: `useSyncExternalStore` needs the same array back for the same value.
      if (stored !== raw) [raw, ids] = [stored, parseShaky(stored)]
    } catch {
      // Blocked storage: what was last read stands.
    }
    return ids
  }

  /** Stores the list and reports whether it was stored; if not, it lasts for this visit only. */
  function save(next: string[]): boolean {
    try {
      storage().setItem(STORAGE_KEY, JSON.stringify(next))
      unsaved = undefined
    } catch {
      unsaved = next
    }
    return !unsaved
  }

  const record = (id: string, knew: boolean) => save(updateShaky(load(), id, knew))

  return { load, save, record, key: STORAGE_KEY }
}
