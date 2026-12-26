import { WORDMARK_FLOOR, WORDMARK_LETTERS, WORDMARK_VIEW_BOX } from '@/geometry/wordmark'
import { SITE_NAME } from '@/lib/site'
import { cn } from '@/lib/utils'

/** The Whyfloor wordmark. Letters take the text colour and the floor the accent; screen readers get the plain word. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox={WORDMARK_VIEW_BOX} role="img" aria-label={SITE_NAME} className={cn('aspect-[3931/1060]', className)}>
      <g transform="scale(1 -1)" fill="currentColor">
        {WORDMARK_LETTERS.map(([x, d]) => (
          <path key={x} transform={`translate(${x} 0)`} d={d} />
        ))}
        <rect {...WORDMARK_FLOOR} className="fill-link" />
      </g>
    </svg>
  )
}
