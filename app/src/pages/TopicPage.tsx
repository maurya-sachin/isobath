import { Link } from 'react-router'
import { useState } from 'react'
import { SeekArt } from '@/components/art'
import { Meter } from '@/components/Meter'
import { Row, Rows } from '@/components/Row'
import { ComingSoon, NotFound, PageShell } from '@/components/PageShell'
import { WARNING_TEXT } from '@/components/question/MetaRow'
import { InlineHtml } from '@/components/question/InlineHtml'
import { QuestionTitle } from '@/components/QuestionTitle'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { questionPath, useTopic } from '@/questions/index-data'
import { formatMonth } from '@/questions/freshness'
import { filterOutline } from '@/questions/outline'
import { chapterStats } from '@/questions/stats'
import type { TopicSummary } from '@/questions/types'
import { track } from '@/analytics/analytics'
import { ankiDownload } from '@/analytics/analyticsEvents'
import { useProgress } from '@/learning/progress'
import { SITE_NAME } from '@/lib/site'
import { cn } from '@/lib/utils'

const INLINE_CODE = '[&_code]:font-mono [&_code]:text-[0.9em]'

export function TopicPage() {
  const topic = useTopic()
  if (!topic) return <NotFound what="Topic" />
  // Keyed so the filter starts empty when moving between topics.
  return <Topic key={topic.slug} topic={topic} />
}

type ChapterStats = ReturnType<typeof chapterStats>
type Chapter = TopicSummary['chapters'][number]
type Question = Chapter['questions'][number]

function Topic({ topic }: { topic: TopicSummary }) {
  return (
    <PageShell crumbs={[{ label: 'Topics', to: '/' }]}>
      <title>{`${topic.title} · ${SITE_NAME}`}</title>
      <TopicHeader topic={topic} />
      <Contents topic={topic} />
    </PageShell>
  )
}

function TopicHeader({ topic }: { topic: TopicSummary }) {
  const { read } = useProgress()
  const stats = chapterStats(topic.chapters)
  const questions = topic.chapters.flatMap((chapter) => chapter.questions)
  // Continue at the first readable question not read yet; fall back to the first readable one.
  const start =
    questions.find((question) => question.hasPage && !read.includes(question.id)) ??
    questions.find((question) => question.hasPage)
  const readCount = questions.filter((question) => read.includes(question.id)).length

  return (
    <header className="mb-6">
      <h1 className="text-3xl font-bold lg:text-4xl">{topic.title}</h1>
      <InlineHtml html={topic.summaryHtml} className={`mt-2 block text-lg text-muted-foreground ${INLINE_CODE}`} />
      {topic.chapters.length > 0 && (
        <>
          <p className="mt-2 text-muted-foreground">
            {stats.total} questions in {topic.chapters.length} chapters, in the order they build on each other.
            {readCount > 0 && ` You’ve read ${readCount}.`}
          </p>
          <TopicActions topic={topic} start={start} hasRead={readCount > 0} />
        </>
      )}
      <TopicFacts topic={topic} stats={stats} />
    </header>
  )
}

function TopicActions({ topic, start, hasRead }: { topic: TopicSummary; start?: Question; hasRead: boolean }) {
  const action = 'h-12 rounded-xl px-5 text-base font-semibold'
  return (
    <>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {start && (
          <Button asChild className={action}>
            <Link to={questionPath(start)}>{hasRead ? 'Continue reading' : 'Start reading'}</Link>
          </Button>
        )}
        {topic.flashcardCount > 0 && (
          <Button asChild variant="outline" className={action}>
            <Link to={`/flashcards/${topic.slug}`}>{topic.flashcardCount} flashcards</Link>
          </Button>
        )}
      </div>
      {topic.flashcardCount > 0 && (
        <p className="mt-2 text-[0.9375rem] text-muted-foreground">
          <a
            href={`/data/topics/${topic.slug}/anki.txt`}
            download={`${SITE_NAME}-${topic.slug}-anki.txt`}
            onClick={() => track(ankiDownload(topic.slug))}
            className="text-link underline underline-offset-4"
          >
            Download for Anki
          </a>
          . Already have an “isobath” deck in Anki?{' '}
          <a
            href={`/data/topics/${topic.slug}/anki-update.txt`}
            download={`${SITE_NAME}-${topic.slug}-anki-update.txt`}
            onClick={() => track(ankiDownload(topic.slug))}
            className="text-link underline underline-offset-4"
          >
            Update it with this file
          </a>{' '}
          instead, now and next time, so cards aren’t added twice.
        </p>
      )}
    </>
  )
}

interface Fact {
  text: string
  warning?: boolean
}

function topicFacts(topic: TopicSummary, stats: ChapterStats): Fact[] {
  // Drafts are readable but not yet reviewed by the maintainer.
  const unreviewed = stats.readable - stats.reviewed
  const facts: Fact[] = []
  if (topic.covers !== null) facts.push({ text: `Covers ${topic.covers}` })
  if (unreviewed > 0) facts.push({ text: `${unreviewed} not yet reviewed` })
  if (stats.lastVerified !== null) facts.push({ text: `Last verified ${formatMonth(stats.lastVerified)}` })
  if (stats.stale > 0) {
    facts.push({ text: stats.stale === 1 ? '1 needs re-checking' : `${stats.stale} need re-checking`, warning: true })
  }
  return facts
}

function TopicFacts({ topic, stats }: { topic: TopicSummary; stats: ChapterStats }) {
  const facts = topicFacts(topic, stats)
  if (facts.length === 0) return null
  return (
    <ul className="mt-4 flex flex-col gap-1 text-sm text-muted-foreground">
      {facts.map((fact) => (
        <li key={fact.text} className={fact.warning ? WARNING_TEXT : undefined}>
          {fact.text}
        </li>
      ))}
    </ul>
  )
}

function Contents({ topic }: { topic: TopicSummary }) {
  const { read } = useProgress()
  const [query, setQuery] = useState('')
  const [unreadOnly, setUnreadOnly] = useState(false)

  if (topic.chapters.length === 0) {
    return (
      <section aria-label="Contents">
        <p className="rounded-xl border-2 border-dashed p-5 text-center text-muted-foreground">
          Chapters for this topic are planned.
        </p>
      </section>
    )
  }

  const shown = filterOutline(topic.chapters, read, { query, unreadOnly })
  const clearFilter = () => {
    setQuery('')
    setUnreadOnly(false)
  }

  return (
    <section aria-label="Contents">
      <ChapterFilter
        query={query}
        onQueryChange={setQuery}
        unreadOnly={unreadOnly}
        onToggleUnreadOnly={() => setUnreadOnly((value) => !value)}
      />
      {shown.length === 0 ? (
        <div className="mt-4 rounded-xl border-2 border-dashed p-5 text-center text-muted-foreground">
          <SeekArt />
          <p className="mt-2">
            Nothing by that name. Try a shorter word, or{' '}
            <button type="button" onClick={clearFilter} className="text-link underline">
              clear the filter
            </button>
            .
          </p>
        </div>
      ) : (
        <ChapterList topicSlug={topic.slug} chapters={shown} read={read} open={query.trim() !== '' || unreadOnly} />
      )}
    </section>
  )
}

interface ChapterFilterProps {
  query: string
  onQueryChange: (query: string) => void
  unreadOnly: boolean
  onToggleUnreadOnly: () => void
}

function ChapterFilter({ query, onQueryChange, unreadOnly, onToggleUnreadOnly }: ChapterFilterProps) {
  return (
    <div className="flex flex-wrap gap-3">
      <Input
        type="search"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Filter this topic"
        aria-label="Filter chapters and questions"
        className="h-12 min-w-44 flex-1 rounded-xl text-base"
      />
      <Button
        variant="outline"
        aria-pressed={unreadOnly}
        onClick={onToggleUnreadOnly}
        className={cn('h-12 rounded-xl', unreadOnly && 'border-foreground bg-foreground text-background')}
      >
        Unread only
      </Button>
    </div>
  )
}

interface ChapterListProps {
  topicSlug: string
  chapters: Chapter[]
  read: readonly string[]
  /** Show each chapter's questions, so filter matches are visible. */
  open: boolean
}

function ChapterList({ topicSlug, chapters, read, open }: ChapterListProps) {
  return (
    <Rows ordered className="mt-3">
      {chapters.map((chapter) => {
        const total = chapter.questions.length
        const chapterRead = chapter.questions.filter((question) => read.includes(question.id)).length
        const number = <span className="w-7 shrink-0 text-muted-foreground tabular-nums">{chapter.number}</span>
        const title = <InlineHtml html={chapter.titleHtml} className={INLINE_CODE} />
        const to = `/${topicSlug}/${chapter.slug}`
        if (!open)
          return (
            <Row
              key={chapter.slug}
              to={to}
              lead={number}
              title={title}
              sub={`${total} questions${chapterRead > 0 ? `, ${chapterRead} read` : ''}`}
              right={<Meter read={chapterRead} total={total} className="w-14" />}
            />
          )
        return (
          <li key={chapter.slug} className="border-b py-3">
            <Link to={to} className="flex gap-3 font-semibold hover:text-link">
              {number}
              {title}
            </Link>
            <ul className="pl-10">
              {chapter.questions.map((question) => (
                <li key={question.id}>
                  <QuestionRow question={question} isRead={read.includes(question.id)} />
                </li>
              ))}
            </ul>
          </li>
        )
      })}
    </Rows>
  )
}

function QuestionRow({ question, isRead }: { question: Question; isRead: boolean }) {
  if (!question.hasPage) {
    return (
      <div className="flex items-baseline justify-between gap-4 py-2 text-muted-foreground">
        <QuestionTitle html={question.titleHtml} />
        <ComingSoon />
      </div>
    )
  }
  return (
    <Link to={questionPath(question)} className="flex items-baseline justify-between gap-4 py-2 hover:text-link">
      <span>
        <QuestionTitle html={question.titleHtml} />
        {question.legacy !== null && <span className={cn('ml-2 text-sm', WARNING_TEXT)}>Legacy</span>}
        {question.stale && <span className={cn('ml-2 text-sm', WARNING_TEXT)}>may be out of date</span>}
      </span>
      {isRead && <span className="shrink-0 text-sm text-muted-foreground">Read</span>}
    </Link>
  )
}
