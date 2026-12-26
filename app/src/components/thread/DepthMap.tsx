import { Link } from 'react-router'
import { ComingSoon } from '@/components/PageShell'
import { QuestionTitle } from '@/components/QuestionTitle'
import { questionPath } from '@/questions/index-data'
import type { ChapterSummary } from '@/questions/types'
import { currentLevel } from '@/questions/thread'
import { cn } from '@/lib/utils'

const LEVELS = [
  { label: 'Your answer', line: 'border-depth-1' },
  { label: 'Why', line: 'border-depth-2' },
  { label: 'Follow-ups', line: 'border-depth-3' },
]

/** Wide screens: how deep you are, and the chapter's other questions. */
export function DepthMap({
  step,
  followUps,
  chapter,
  currentId,
}: {
  step: number
  followUps: number
  chapter: ChapterSummary
  currentId: string
}) {
  const current = currentLevel(step)
  const levels = followUps > 0 ? LEVELS : LEVELS.slice(0, 2)
  return (
    <aside
      data-aside
      aria-label="Depth and other questions"
      className="sticky top-[calc(var(--header-height)+1.25rem)] hidden max-h-[calc(100dvh-var(--header-height)-7rem)] w-56 shrink-0 overflow-y-auto lg:block"
    >
      <ol aria-label="Levels" className="text-muted-foreground">
        {levels.map((level, index) => (
          <li
            key={level.label}
            aria-current={index === current ? 'step' : undefined}
            className={cn(
              'border-l-6 py-2 pl-3.5',
              index <= current ? level.line : 'border-border',
              index === current && 'font-bold text-foreground',
            )}
          >
            {level.label}
          </li>
        ))}
      </ol>
      <nav aria-label="Questions in this chapter" className="mt-6">
        <p className="mb-1 text-muted-foreground">
          In <QuestionTitle html={chapter.titleHtml} />
        </p>
        <ol>
          {chapter.questions.map((question) => (
            <li key={question.id}>
              {question.hasPage ? (
                <Link
                  to={questionPath(question)}
                  aria-current={question.id === currentId ? 'page' : undefined}
                  className={cn(
                    'block py-1.5 leading-snug text-muted-foreground hover:text-foreground',
                    question.id === currentId && 'font-bold text-foreground',
                  )}
                >
                  <QuestionTitle html={question.titleHtml} />
                </Link>
              ) : (
                <p className="py-1.5 leading-snug text-muted-foreground">
                  <QuestionTitle html={question.titleHtml} /> <ComingSoon />
                </p>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </aside>
  )
}
