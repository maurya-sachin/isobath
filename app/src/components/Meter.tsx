import { cn } from '@/lib/utils'

/** A small bar of how much is read; the count in words is beside it. */
export function Meter({ read, total, className }: { read: number; total: number; className?: string }) {
  return (
    <span aria-hidden="true" className={cn('block h-1.5 overflow-hidden rounded-full bg-border', className)}>
      <span className="block h-full bg-foreground" style={{ width: total === 0 ? 0 : `${(read / total) * 100}%` }} />
    </span>
  )
}
