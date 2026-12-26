import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { SeekArt } from '@/components/art'
import { Row, Rows } from '@/components/Row'
import { ComingSoon, NotFound, PageShell } from '@/components/PageShell'
import { InlineHtml } from '@/components/question/InlineHtml'
import { DifficultyLabel } from '@/components/Difficulty'
import { QuestionTitle } from '@/components/QuestionTitle'
import { Button } from '@/components/ui/button'
import { findChapter, questionPath, useTopic } from '@/questions/index-data'
import { chapterStats } from '@/questions/stats'
import type { Difficulty } from '@/questions/types'
import { useProgress } from '@/learning/progress'
import { SITE_NAME } from '@/lib/site'
import { cn } from '@/lib/utils'

const LEVELS: Difficulty[] = ['easy', 'medium', 'hard']

export function ChapterPage() {
  const params = useParams()
  const topic = useTopic()
  const chapter = topic && findChapter(topic, params.chapter)
  const { read } = useProgress()
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null)
  const [coreOnly, setCoreOnly] = useState(false)
  if (!topic || !chapter) return <NotFound what="Chapter" />

  const stats = chapterStats([chapter])
  const shown = chapter.questions.filter(
    (question) => (!difficulty || question.difficulty === difficulty) && (!coreOnly || question.core),
  )
  const filtering = difficulty !== null || coreOnly

  return (
    <PageShell
      crumbs={[
        { label: 'Topics', to: '/' },
        { label: topic.title, to: `/${topic.slug}` },
      ]}
    >
      <title>{`${chapter.title} · ${topic.title} · ${SITE_NAME}`}</title>
      <p className="text-muted-foreground">Chapter {chapter.number}</p>
      <h1 className="mt-1 text-3xl font-bold lg:text-4xl">
        <InlineHtml html={chapter.titleHtml} className="[&_code]:font-mono [&_code]:text-[0.93em]" />
      </h1>
      <InlineHtml
        html={chapter.summaryHtml}
        className="mt-2 block text-lg text-muted-foreground [&_code]:font-mono [&_code]:text-[0.93em]"
      />

      {stats.readable > 0 && (
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Button asChild className="h-12 rounded-xl px-5 text-base font-semibold">
            <Link to={`/practice/${topic.slug}/${chapter.slug}`}>Practise this chapter</Link>
          </Button>
          <Button asChild variant="outline" className="h-12 rounded-xl px-5 text-base font-semibold">
            <Link to={`/cheatsheet/${topic.slug}/${chapter.slug}`}>Cheat sheet</Link>
          </Button>
        </div>
      )}

      <div role="group" aria-label="Filter questions" className="mt-5 flex flex-wrap gap-2">
        {LEVELS.map((level) => (
          <FilterChip
            key={level}
            pressed={difficulty === level}
            onClick={() => setDifficulty(difficulty === level ? null : level)}
          >
            <span className="capitalize">{level}</span> · {stats.byDifficulty[level]}
          </FilterChip>
        ))}
        <FilterChip pressed={coreOnly} onClick={() => setCoreOnly(!coreOnly)}>
          Core · {stats.core}
        </FilterChip>
        {filtering && (
          <button
            type="button"
            onClick={() => {
              setDifficulty(null)
              setCoreOnly(false)
            }}
            className="px-2 text-muted-foreground hover:text-foreground"
          >
            Clear filters
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="mt-4 rounded-xl border-2 border-dashed p-5 text-center text-muted-foreground">
          <SeekArt />
          <p className="mt-2">Nothing matches both filters. Switch one off.</p>
        </div>
      ) : (
        <Rows ordered className="mt-4">
          {shown.map((question) => (
            <Row
              key={question.id}
              to={question.hasPage ? questionPath(question) : undefined}
              title={<QuestionTitle html={question.titleHtml} />}
              sub={
                <span className="flex flex-wrap items-center gap-x-4">
                  {question.hasPage ? <DifficultyLabel difficulty={question.difficulty} /> : <ComingSoon />}
                  {question.core && <span>Core</span>}
                </span>
              }
              right={read.includes(question.id) && 'Read'}
            />
          ))}
        </Rows>
      )}
    </PageShell>
  )
}

function FilterChip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-11 items-center gap-1 rounded-full border px-4 hover:bg-muted',
        pressed && 'border-foreground bg-foreground text-background hover:bg-foreground',
      )}
    >
      {children}
    </button>
  )
}
