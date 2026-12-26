import type { ReactNode, Ref } from 'react'
import { Link } from 'react-router'
import { X } from 'lucide-react'
import { DoneArt } from '@/components/art'

/**
 * A practice or flashcard sitting: a way out, how far along, one thing at a time and the buttons at the bottom.
 * The site header steps aside (Layout.tsx), so nothing competes with the question.
 */
export function SessionPage({
  title,
  done,
  total,
  progressLabel,
  children,
  dock,
}: {
  title: string
  done: number
  total: number
  progressLabel: string
  children: ReactNode
  dock?: ReactNode
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="mx-auto flex min-h-16 w-full max-w-180 items-center justify-between gap-3 px-4">
        <Link
          to="/practice"
          aria-label="End session"
          className="flex size-11 shrink-0 items-center justify-center rounded-lg border"
        >
          <X aria-hidden="true" className="size-5" />
        </Link>
        <p className="min-w-0 truncate text-muted-foreground">{title}</p>
        <p aria-live="polite" className="shrink-0 text-muted-foreground tabular-nums">
          {Math.min(done + 1, total)} of {total}
        </p>
      </div>
      <Segments done={done} total={total} label={progressLabel} />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-180 flex-1 px-4 py-6 [overflow-wrap:anywhere] outline-none"
      >
        {children}
      </main>
      {dock}
    </div>
  )
}

/** Progress as one bar per item, or a single filling bar once there are too many to tell apart. */
function Segments({ done, total, label }: { done: number; total: number; label: string }) {
  const separate = total <= 24
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      className="mx-auto flex w-full max-w-180 gap-1 px-4"
    >
      {separate ? (
        Array.from({ length: total }, (_, index) => (
          <span key={index} className={`h-1.5 flex-1 rounded-sm ${index < done ? 'bg-foreground' : 'bg-border'}`} />
        ))
      ) : (
        <span className="h-1.5 flex-1 overflow-hidden rounded-sm bg-border">
          <span className="block h-full bg-foreground" style={{ width: `${(done / total) * 100}%` }} />
        </span>
      )}
    </div>
  )
}

/** The end of a sitting: the drawing, a heading that takes focus, what happened, and where to go next. */
export function SessionDone({
  title,
  headingRef,
  children,
  actions,
}: {
  title: string
  headingRef: Ref<HTMLHeadingElement>
  children: ReactNode
  actions: ReactNode
}) {
  return (
    <div className="mx-auto max-w-180 px-4 py-10 text-center">
      <DoneArt />
      <h1 ref={headingRef} tabIndex={-1} className="mt-2 text-3xl font-bold outline-none">
        {title}
      </h1>
      <div className="mt-3 text-lg text-muted-foreground">{children}</div>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">{actions}</div>
    </div>
  )
}
