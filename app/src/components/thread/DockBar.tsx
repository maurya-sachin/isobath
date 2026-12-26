import { useRef, type ReactNode } from 'react'
import { usePublishedHeight } from '@/hooks/usePublishedHeight'

export const DOCK_BUTTON = 'h-12 flex-1 rounded-xl px-5 text-base font-semibold'

/** The bar at the bottom of a question or a session, where a thumb reaches the one main button. */
export function DockBar({ children }: { children: ReactNode }) {
  const bar = useRef<HTMLDivElement>(null)
  usePublishedHeight(bar, '--dock-height')
  return (
    <div
      ref={bar}
      data-dock
      className="sticky bottom-[var(--consent-height,0px)] z-20 border-t bg-background px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] print:hidden"
    >
      <div className="mx-auto flex max-w-170 flex-wrap items-center justify-center gap-2.5">{children}</div>
    </div>
  )
}
