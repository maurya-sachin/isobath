import { DifficultyLabel } from '@/components/Difficulty'
import { formatMonth } from '@/questions/freshness'
import type { Difficulty, Status } from '@/questions/types'

/** Warning text that keeps 4.5:1 on the page, card and muted surfaces in both themes (checked in palette.test.ts). */
export const WARNING_TEXT = 'text-warn-foreground'

const FREQUENCY_LABEL = ['', 'rarely', 'sometimes', 'often', 'very often', 'almost always']

interface MetaRowProps {
  status: Status
  difficulty: Difficulty
  frequency: number
  verified: string
  stale: boolean
  legacy: string | null
}

export function MetaRow({ status, difficulty, frequency, verified, stale, legacy }: MetaRowProps) {
  return (
    <>
      <ul
        aria-label="Question details"
        className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.9375rem] text-muted-foreground"
      >
        <li>
          <DifficultyLabel difficulty={difficulty} />
        </li>
        <li>Asked {FREQUENCY_LABEL[frequency]}</li>
        <li>
          <LifecycleLabel status={status} legacy={legacy !== null} />
        </li>
        <li>
          Verified {formatMonth(verified)}
          {stale && <span className={WARNING_TEXT}> · may be out of date</span>}
        </li>
      </ul>
      {legacy !== null && <p className="mt-3 text-[0.9375rem] text-muted-foreground">Legacy: {legacy}</p>}
    </>
  )
}

/** Draft, Reviewed or Legacy; a legacy question is labelled so whatever its status. */
function LifecycleLabel({ status, legacy }: { status: Status; legacy: boolean }) {
  if (legacy) return <span className="rounded-md bg-warn px-2 py-0.5 text-warn-foreground">Legacy</span>
  if (status === 'published')
    return <span className="rounded-md border border-link px-2 py-0.5 text-link">Reviewed</span>
  return <span className="rounded-md bg-warn px-2 py-0.5 text-warn-foreground">Draft: not reviewed yet</span>
}
