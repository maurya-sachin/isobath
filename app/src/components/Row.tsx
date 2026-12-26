import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

/** A list of rows, ruled above and below. */
export function Rows({
  children,
  ordered = false,
  className,
}: {
  children: ReactNode
  ordered?: boolean
  className?: string
}) {
  const Tag = ordered ? 'ol' : 'ul'
  return <Tag className={cn('border-t', className)}>{children}</Tag>
}

/** One thing to open: a title, a line about it, and a note on the right. Without `to` it is not a link yet. */
export function Row({
  to,
  title,
  sub,
  right,
  lead,
}: {
  to?: string
  title: ReactNode
  sub?: ReactNode
  right?: ReactNode
  lead?: ReactNode
}) {
  const body = (
    <>
      {lead}
      <span className="min-w-0 flex-1">
        <span className="block text-[1.0625rem] leading-snug font-semibold">{title}</span>
        {sub && <span className="block text-[0.9375rem] text-muted-foreground">{sub}</span>}
      </span>
      {right && <span className="shrink-0 text-right text-[0.9375rem] text-muted-foreground">{right}</span>}
      {to && <ChevronRight aria-hidden="true" className="size-4.5 shrink-0 text-muted-foreground" />}
    </>
  )
  const layout = 'flex min-h-16 w-full items-center gap-3 py-3'
  return (
    <li className="border-b">
      {to ? (
        <Link to={to} className={cn(layout, 'hover:text-link')}>
          {body}
        </Link>
      ) : (
        <div className={layout}>{body}</div>
      )}
    </li>
  )
}
