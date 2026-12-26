import { useState, type Ref } from 'react'
import { Link, useLoaderData, useLocation, useParams } from 'react-router'
import { Html } from '@/components/question/Html'
import { InlineHtml } from '@/components/question/InlineHtml'
import { NotFound, PageShell } from '@/components/PageShell'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/Kbd'
import { SegmentBar, SessionCard, SessionHeader } from '@/components/SessionLayout'
import { SessionProgress } from '@/components/SessionProgress'
import { track } from '@/analytics/analytics'
import { practiceAnswer, practiceSessionFinish } from '@/analytics/analyticsEvents'
import { recordShaky } from '@/learning/shakyStore'
import { SITE_NAME } from '@/lib/site'
import { useSessionFocus } from '@/hooks/useSessionFocus'
import { useShortcuts } from '@/hooks/useShortcuts'
import { findChapter, type loadPractice } from '@/questions/index-data'
import type { QuestionPage as QuestionData } from '@/questions/types'
import type { ShakySession } from '@/routes'

const CODE_STYLE = '[&_code]:font-mono [&_code]:text-[0.9em]'

const SHAKY_TITLE = 'Shaky questions'
/** Marks a session the reader chose from a summary, which takes focus: the link they pressed is gone. */
const FROM_SUMMARY = { fromSummary: true }

interface SessionProps {
  title: string
  questions: QuestionData[]
  /** Where to go after the last question, when a later chapter has questions to practice. */
  next: { title: string; to: string } | undefined
}

function Summary({
  title,
  unsaved,
  questions,
  missed,
  next,
  headingRef,
  onRestart,
}: SessionProps & {
  missed: QuestionData[]
  unsaved: boolean
  headingRef: Ref<HTMLHeadingElement>
  onRestart: () => void
}) {
  const knew = questions.length - missed.length
  return (
    <>
      <SessionHeader title={title} />
      <SessionProgress done={questions.length} total={questions.length} label="Questions answered" />
      <SessionCard>
        <h1 ref={headingRef} tabIndex={-1} className="font-heading text-2xl leading-snug outline-none sm:text-3xl">
          You knew {knew} of {questions.length}
        </h1>
        <div className="mt-5">
          <SegmentBar
            label={`${knew} knew, ${missed.length} missed`}
            segments={[
              { count: knew, className: 'bg-depth-4' },
              { count: missed.length, className: 'bg-depth-1' },
            ]}
          />
        </div>
        {missed.length > 0 && (
          <>
            <h2 className="mt-8 mb-1 text-sm font-semibold">Review these</h2>
            <p className="mb-3 text-sm text-muted-foreground">
              {unsaved ? (
                "This browser's storage is full or blocked, so these are kept for this visit only."
              ) : (
                <>
                  Saved to{' '}
                  <Link to="/practice/shaky" state={FROM_SUMMARY} className="text-link underline">
                    shaky questions
                  </Link>{' '}
                  until you get them.
                </>
              )}
            </p>
            <ul className="divide-y rounded-lg border">
              {missed.map((question) => (
                <li key={question.id}>
                  <Link to={`/${question.id}`} className="block px-4 py-3 text-sm hover:bg-muted">
                    <InlineHtml html={question.titleHtml} className={CODE_STYLE} />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="mt-auto flex flex-wrap gap-3 pt-8">
          <Button onClick={onRestart}>Practice again</Button>
          {next && (
            <Button asChild variant="outline">
              <Link to={next.to}>Next chapter: {next.title}</Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link to="/practice">Back to practice</Link>
          </Button>
        </div>
      </SessionCard>
    </>
  )
}

function Session({
  title,
  questions,
  next,
  onFinish,
  focusOnStart,
}: SessionProps & { onFinish?: (knew: number, missed: number) => void; focusOnStart?: boolean }) {
  const [position, setPosition] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [missed, setMissed] = useState<QuestionData[]>([])
  const [unsaved, setUnsaved] = useState(false)

  function restart() {
    setPosition(0)
    setRevealed(false)
    setMissed([])
  }

  function record(gotIt: boolean) {
    track(practiceAnswer(questions[position].id, gotIt))
    setUnsaved(!recordShaky(questions[position].id, gotIt))
    const missedCount = missed.length + (gotIt ? 0 : 1)
    if (position + 1 === questions.length) onFinish?.(questions.length - missedCount, missedCount)
    if (!gotIt) setMissed((previous) => [...previous, questions[position]])
    setPosition(position + 1)
    setRevealed(false)
  }

  const finished = position >= questions.length
  const { promptRef, answerRef, doneRef } = useSessionFocus<HTMLHeadingElement, HTMLElement>(
    position,
    revealed,
    finished,
    focusOnStart,
  )
  useShortcuts(
    finished
      ? {}
      : revealed
        ? { '1': () => record(false), '2': () => record(true) }
        : { ' ': () => setRevealed(true), Enter: () => setRevealed(true) },
  )

  if (finished)
    return (
      <Summary
        title={title}
        unsaved={unsaved}
        questions={questions}
        missed={missed}
        next={next}
        headingRef={doneRef}
        onRestart={restart}
      />
    )

  const question = questions[position]
  return (
    <>
      <SessionHeader title={title} status={`${position + 1} of ${questions.length}`} />
      <SessionProgress done={position} total={questions.length} label="Questions answered" />
      <SessionCard>
        <h1 ref={promptRef} tabIndex={-1} className="font-heading text-2xl leading-snug outline-none sm:text-3xl">
          <InlineHtml html={question.titleHtml} className={CODE_STYLE} />
        </h1>
        {revealed ? (
          <>
            <hr className="my-6" />
            <section ref={answerRef} tabIndex={-1} aria-label="Answer" className="outline-none">
              <section aria-label="30-second answer">
                <h2 className="mb-2 text-sm font-semibold text-muted-foreground">30-second answer</h2>
                <div className="rounded-xl bg-tldr px-4 py-4 text-base leading-relaxed sm:px-6 sm:py-5 sm:text-lg">
                  <InlineHtml html={question.tldrHtml} className={CODE_STYLE} />
                </div>
              </section>
              <div className="mt-6">
                <Html html={question.answerHtml} />
              </div>
            </section>
            <Link to={`/${question.id}`} className="mt-4 self-start text-sm text-link hover:text-link-hover">
              Read the full question
            </Link>
          </>
        ) : (
          <p className="mt-4 text-muted-foreground">Say your answer out loud, then reveal it.</p>
        )}
      </SessionCard>
      {revealed ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-sm">
          <Button variant="outline" aria-keyshortcuts="1" onClick={() => record(false)}>
            Missed it
            <Kbd>1</Kbd>
          </Button>
          <Button aria-keyshortcuts="2" onClick={() => record(true)}>
            Got it
            <Kbd>2</Kbd>
          </Button>
        </div>
      ) : (
        <Button className="mt-4 w-full sm:w-auto" aria-keyshortcuts="Space" onClick={() => setRevealed(true)}>
          Reveal answer
          <Kbd>Space</Kbd>
        </Button>
      )}
    </>
  )
}

export function PracticePage() {
  const params = useParams()
  const { topic, questions } = useLoaderData<Awaited<ReturnType<typeof loadPractice>>>()
  const chapter = topic && findChapter(topic, params.chapter)
  if (!topic || !chapter) return <NotFound what="Chapter" />
  const nextChapter = topic.chapters
    .slice(topic.chapters.indexOf(chapter) + 1)
    .find((later) => later.questions.some((question) => question.hasPage))

  return (
    <PageShell
      crumbs={[
        { label: 'Practice', to: '/practice' },
        { label: topic.title, to: `/practice/${topic.slug}` },
        { label: chapter.title, to: `/${topic.slug}/${chapter.slug}` },
      ]}
    >
      <title>{`Practice: ${chapter.title} · ${SITE_NAME}`}</title>
      {questions.length === 0 ? (
        <p className="text-muted-foreground">No published questions in this chapter yet.</p>
      ) : (
        // Keyed so moving between chapters starts a fresh session.
        <div className="mx-auto max-w-2xl">
          <Session
            key={chapter.slug}
            title="Questions"
            onFinish={(knew, missed) => track(practiceSessionFinish(topic.slug, chapter.slug, knew, missed))}
            questions={questions}
            next={nextChapter && { title: nextChapter.title, to: `/practice/${topic.slug}/${nextChapter.slug}` }}
          />
        </div>
      )}
    </PageShell>
  )
}

/** The questions marked "Missed it", from every topic. */
export function ShakyPracticePage() {
  // The list shrinks as answers are recorded; the loaded session stays as it was.
  const { id, questions } = useLoaderData<ShakySession>()
  const fromSummary = Boolean((useLocation().state as typeof FROM_SUMMARY | null)?.fromSummary)

  return (
    <PageShell crumbs={[{ label: 'Practice', to: '/practice' }]}>
      <title>{`${SHAKY_TITLE} · ${SITE_NAME}`}</title>
      {questions.length === 0 ? (
        <>
          <h1 className="font-heading text-3xl font-medium tracking-tight">{SHAKY_TITLE}</h1>
          <p className="mt-3 text-muted-foreground">
            Nothing is shaky. Questions you mark “Missed it” while practising come back here.
          </p>
          <Button asChild className="mt-5">
            <Link to="/practice">Practise questions</Link>
          </Button>
        </>
      ) : (
        <div className="mx-auto max-w-2xl">
          <Session key={id} title={SHAKY_TITLE} questions={questions} next={undefined} focusOnStart={fromSummary} />
        </div>
      )}
    </PageShell>
  )
}
