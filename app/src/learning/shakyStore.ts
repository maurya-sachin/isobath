// The shaky-question list in this browser's localStorage (there are no accounts).

import { useSyncExternalStore } from 'react'
import { createShakyList } from './shaky.ts'

const list = createShakyList(() => localStorage)
const listeners = new Set<() => void>()
const NONE: string[] = []

export const loadShakyIds = list.load

function notify(): void {
  listeners.forEach((listener) => listener())
}

/** Stores the list and reports whether it was stored; if not (storage blocked or full), it lasts for this visit only. */
export function saveShaky(ids: string[]): boolean {
  const stored = list.save(ids)
  notify()
  return stored
}

/** Records a practice answer. Returns whether it was stored. */
export function recordShaky(id: string, knew: boolean): boolean {
  const stored = list.record(id, knew)
  notify()
  return stored
}

/** Forgets questions the site no longer has. */
export function pruneShaky(gone: readonly string[]): void {
  if (gone.length > 0) saveShaky(loadShakyIds().filter((id) => !gone.includes(id)))
}

/** Another tab changed (or cleared) the stored value. */
function handleStorage(event: StorageEvent): void {
  if (event.key === null || event.key === list.key) notify()
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener('storage', handleStorage)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', handleStorage)
  }
}

/** The shaky questions; empty while rendering on the server. */
export function useShaky(): string[] {
  return useSyncExternalStore(subscribe, loadShakyIds, () => NONE)
}
