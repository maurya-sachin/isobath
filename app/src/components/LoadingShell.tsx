import { LoadingArt } from '@/components/art'

/** Shown while the first data loads on pages served from the app shell (no prerendered markup to hydrate). */
export function LoadingShell() {
  return (
    <div aria-busy="true" className="min-h-screen px-4 pt-24 text-center">
      <LoadingArt />
      <p className="mt-3 text-muted-foreground">Digging it up…</p>
    </div>
  )
}
