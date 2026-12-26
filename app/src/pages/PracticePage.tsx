import { useState, type Ref } from 'react'
import { Link, useLoaderData, useLocation, useParams } from 'react-router'
import { Html } from '@/components/question/Html'
import { InlineHtml } from '@/components/question/InlineHtml'
import { NotFound, PageShell } from '@/components/PageShell'
import { DoneArt } from '@/components/art'
import { Cover } from '@/components/thread/Cover'
import { DOCK_BUTTON, DockBar } from '@/components/thread/DockBar'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/Kbd'
import { SessionDone, SessionPage } from '@/components/SessionLayout'
import { track } from '@/analytics/analytics'
import { practiceAnswer, practiceSessionFinish } from '@/analytics/analyticsEvents'
import { recordShaky } from '@/learning/shakyStore'
import { SITE_NAME } from '@/lib/site'
import { playSound } from '@/lib/sound'
import { cn } from '@/lib/utils'
import { useSessionFocus } from '@/hooks/useSessionFocus'
import { useShortcuts } from '@/hooks/useShortcuts'
import { findChapter, type loadPractice } from '@/questions/index-data'
import type { QuestionPage as QuestionData } from '@/questions/types'
import type { ShakySession } from '@/routes'

const CODE_STYLE = '[&_code]:font-mono [&_code]:text-[0.9em]'

const ACTION = 'h-12 rounded-xl px-5 text-base font-semibold'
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
  questions,
  missed,
  unsaved,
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
    <main id="main" tabIndex={-1} className="outline-none">
      <SessionDone
        title="That’s the floor."
        headingRef={headingRef}
        actions={
          <>
            <Button variant="outline" className={ACTION} onClick={onRestart}>
              Go again
            </Button>
            {next && (
              <Button asChild variant="outline" className={cn(ACTION, 'h-auto min-h-12 py-2.5 whitespace-normal')}>
                <Link to={next.to}>Next chapter: {next.title}</Link>
              </Button>
            )}
            <Button asChild className={ACTION}>
              <Link to="/practice">Back to practice</Link>
            </Button>
          </>
        }
      >
        <p>
          You had {knew} of {questions.length}.{missed.length > 0 && ` ${missed.length} still shaky.`}
        </p>
      </SessionDone>
      {missed.length > 0 && <Missed missed={missed} unsaved={unsaved} />}
    </main>
  )
}

function Missed({ missed, unsaved }: { missed: QuestionData[]; unsaved: boolean }) {
  return (
    <section aria-labelledby="missed" className="mx-auto max-w-180 px-4 pb-12">
      <h2 id="missed" className="mb-1 text-lg font-semibold">
        Still shaky
      </h2>
      <p className="mb-3 text-muted-foreground">
        {unsaved ? (
          'I couldn’t save these on this device, so they are kept for this visit only.'
        ) : (
          <>
            They will be waiting in{' '}
            <Link to="/practice/shaky" state={FROM_SUMMARY} className="text-link underline">
              shaky questions
            </Link>
            .
          </>
        )}
      </p>
      <ul className="divide-y border-y">
        {missed.map((question) => (
          <li key={question.id}>
            <Link to={`/${question.id}`} className="block py-3 hover:text-link">
              <InlineHtml html={question.titleHtml} className={CODE_STYLE} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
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
    playSound(gotIt ? 'had' : 'again')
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
    <SessionPage
      title={title}
      done={position}
      total={questions.length}
      progressLabel="Questions answered"
      dock={<AnswerDock revealed={revealed} onReveal={() => setRevealed(true)} onRecord={record} />}
    >
      <h1
        ref={promptRef}
        tabIndex={-1}
        className="mb-4 text-[1.6875rem] leading-[1.22] font-bold outline-none sm:text-3xl"
      >
        <InlineHtml html={question.titleHtml} className={CODE_STYLE} />
      </h1>
      {revealed ? (
        <section ref={answerRef} tabIndex={-1} aria-labelledby="answer" className="lands outline-none">
          <h2 id="answer" className="mb-3 text-xl font-semibold">
            Your answer
          </h2>
          <p className="rounded-xl bg-tldr px-4 py-4 text-lg leading-relaxed text-tldr-foreground">
            <InlineHtml html={question.tldrHtml} className={CODE_STYLE} />
          </p>
          <div className="mt-4">
            <Html html={question.answerHtml} />
          </div>
          <Link to={`/${question.id}`} className="mt-4 inline-block font-semibold text-link underline">
            Open the full question
          </Link>
        </section>
      ) : (
        <Cover>Say it out loud first. Then check yourself.</Cover>
      )}
    </SessionPage>
  )
}

function AnswerDock({
  revealed,
  onReveal,
  onRecord,
}: {
  revealed: boolean
  onReveal: () => void
  onRecord: (gotIt: boolean) => void
}) {
  if (!revealed)
    return (
      <DockBar>
        <Button className={DOCK_BUTTON} aria-keyshortcuts="Space" onClick={onReveal}>
          Check my answer
          <Kbd>Space</Kbd>
        </Button>
      </DockBar>
    )
  return (
    <DockBar>
      <p className="w-full text-center text-muted-foreground">Could you have said that?</p>
      <Button variant="outline" className={DOCK_BUTTON} aria-keyshortcuts="1" onClick={() => onRecord(false)}>
        Still shaky
        <Kbd>1</Kbd>
      </Button>
      <Button className={DOCK_BUTTON} aria-keyshortcuts="2" onClick={() => onRecord(true)}>
        I had it
        <Kbd>2</Kbd>
      </Button>
    </DockBar>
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
    <>
      <title>{`Practice: ${chapter.title} · ${SITE_NAME}`}</title>
      {questions.length === 0 ? (
        <PageShell crumbs={[{ label: 'Practice', to: '/practice' }]}>
          <p className="text-muted-foreground">No published questions in this chapter yet.</p>
        </PageShell>
      ) : (
        // Keyed so moving between chapters starts a fresh session.
        <Session
          key={chapter.slug}
          title={chapter.title}
          onFinish={(knew, missed) => track(practiceSessionFinish(topic.slug, chapter.slug, knew, missed))}
          questions={questions}
          next={nextChapter && { title: nextChapter.title, to: `/practice/${topic.slug}/${nextChapter.slug}` }}
        />
      )}
    </>
  )
}

/** The questions marked "Missed it", from every topic. */
export function ShakyPracticePage() {
  // The list shrinks as answers are recorded; the loaded session stays as it was.
  const { id, questions } = useLoaderData<ShakySession>()
  const fromSummary = Boolean((useLocation().state as typeof FROM_SUMMARY | null)?.fromSummary)

  return (
    <>
      <title>{`${SHAKY_TITLE} · ${SITE_NAME}`}</title>
      {questions.length === 0 ? (
        <PageShell crumbs={[{ label: 'Practice', to: '/practice' }]}>
          <div className="text-center">
            <DoneArt />
            <h1 className="mt-2 text-3xl font-bold">{SHAKY_TITLE}</h1>
            <p className="mt-3 text-muted-foreground">
              You’re all caught up. Anything you mark “Still shaky” comes back here.
            </p>
            <Button asChild className={cn(ACTION, 'mt-5')}>
              <Link to="/practice">Back to practice</Link>
            </Button>
          </div>
        </PageShell>
      ) : (
        <Session key={id} title={SHAKY_TITLE} questions={questions} next={undefined} focusOnStart={fromSummary} />
      )}
    </>
  )
}
