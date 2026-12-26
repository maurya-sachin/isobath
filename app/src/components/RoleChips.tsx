import { Link } from 'react-router'
import type { RolePath } from '@/questions/types'
import { cn } from '@/lib/utils'

/** "Frontend engineer" reads as "Frontend" on a chip. */
const roleName = (path: RolePath) => path.title.replace(/ engineer$/i, '').replace(/^Any$/, 'Any engineer')

/** Role choices; each is its own address, so a role can be linked and bookmarked. */
export function RoleChips({ paths, current }: { paths: RolePath[]; current?: string }) {
  const chip = (to: string, label: string, on: boolean) => (
    <li key={to}>
      <Link
        to={to}
        aria-current={on ? 'page' : undefined}
        className={cn(
          'inline-flex min-h-11 items-center rounded-full border px-4',
          on ? 'border-foreground bg-foreground text-background' : 'hover:bg-muted',
        )}
      >
        {label}
      </Link>
    </li>
  )
  return (
    <ul aria-label="Show the roadmap for" className="flex flex-wrap gap-2">
      {current !== undefined && chip('/roadmap', 'Everything', current === 'all')}
      {paths.map((path) => chip(`/paths/${path.slug}`, roleName(path), current === path.slug))}
    </ul>
  )
}
