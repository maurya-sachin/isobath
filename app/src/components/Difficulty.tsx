import type { Difficulty } from '@/questions/types'

const BARS: Record<Difficulty, number> = { easy: 1, medium: 2, hard: 3 }

/** The word plus one to three bars in text colour: difficulty never has a colour of its own. */
export function DifficultyLabel({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span aria-hidden="true" className="inline-flex gap-0.5">
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={`h-3 w-1.5 rounded-[1px] border border-current ${bar <= BARS[difficulty] ? 'bg-current' : ''}`}
          />
        ))}
      </span>
      <span className="capitalize">{difficulty}</span>
    </span>
  )
}
