import { useRef } from 'react'
import { Link, useLocation } from 'react-router'
import { NavIcon, type NavIconName } from '@/components/NavIcon'
import { usePublishedHeight } from '@/hooks/usePublishedHeight'
import { cn } from '@/lib/utils'

const LINKS: { to: string; label: string; icon: NavIconName }[] = [
  { to: '/', label: 'Topics', icon: 'topics' },
  { to: '/roadmap', label: 'Roadmap', icon: 'roadmap' },
  { to: '/practice', label: 'Practice', icon: 'practice' },
]

/** Which of the three a page belongs to; paths are part of the roadmap, and topic pages of topics. */
function sectionOf(pathname: string): string | null {
  const first = `/${pathname.split('/')[1] ?? ''}`
  if (first === '/roadmap' || first === '/paths') return '/roadmap'
  if (first === '/practice' || first === '/flashcards') return '/practice'
  if (['/privacy', '/changelog', '/cheatsheet'].includes(first)) return null
  return '/'
}

/** Wide screens: the links beside the wordmark. */
export function TopNav() {
  const section = sectionOf(useLocation().pathname)
  return (
    <nav aria-label="Main" className="ml-6 hidden items-center gap-1 md:flex">
      {LINKS.map(({ to, label }) => (
        <Link
          key={to}
          to={to}
          aria-current={section === to ? 'page' : undefined}
          className={cn(
            'border-b-3 px-3.5 py-2 font-semibold',
            section === to
              ? 'border-link text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}

/** Phones: a menu at the bottom, where a thumb reaches it. */
export function BottomTabs({ onSearch }: { onSearch: () => void }) {
  const section = sectionOf(useLocation().pathname)
  const bar = useRef<HTMLElement>(null)
  usePublishedHeight(bar, '--tabs-height')
  const tab = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 border-t-3 text-sm'
  return (
    <nav
      ref={bar}
      data-tabs
      aria-label="Main"
      className="fixed inset-x-0 bottom-[var(--consent-height,0px)] z-30 flex border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      {LINKS.map(({ to, label, icon }) => (
        <Link
          key={to}
          to={to}
          aria-current={section === to ? 'page' : undefined}
          className={cn(tab, section === to ? 'border-link font-semibold' : 'border-transparent text-muted-foreground')}
        >
          <NavIcon name={icon} />
          {label}
        </Link>
      ))}
      <button
        type="button"
        onClick={onSearch}
        className={cn(tab, 'cursor-pointer border-transparent text-muted-foreground')}
      >
        <NavIcon name="search" />
        Search
      </button>
    </nav>
  )
}
