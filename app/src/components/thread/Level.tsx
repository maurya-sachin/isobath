import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/utils'

const COLOURS = ['var(--depth-1)', 'var(--depth-2)', 'var(--depth-3)'] as const

/**
 * One level of the thread, with its depth line. `lands` plays the reveal. The content is always in the page, for
 * search engines and readers without scripts; `covered` only hides it.
 */
export function Level({
  depth,
  lands,
  covered = false,
  labelledBy,
  children,
}: {
  depth: 0 | 1 | 2
  lands: boolean
  covered?: boolean
  labelledBy: string
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      data-covered={covered || undefined}
      className={cn('level mt-8', lands && 'lands')}
      style={{ '--level-colour': COLOURS[depth] } as CSSProperties}
    >
      {children}
    </section>
  )
}
