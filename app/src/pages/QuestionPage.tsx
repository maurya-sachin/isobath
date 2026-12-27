import { useEffect } from 'react'
import { Link, useLoaderData, useLocation, useParams } from 'react-router'
import { Exercises } from '@/components/question/Exercises'
import { Html } from '@/components/question/Html'
import { MetaRow } from '@/components/question/MetaRow'
import { SuggestFix } from '@/components/question/SuggestFix'
import { DepthMap } from '@/components/thread/DepthMap'
import { Dock } from '@/components/thread/Dock'
import { Thread } from '@/components/thread/Thread'
import { QuestionTools } from '@/components/thread/Tools'
import { useThread } from '@/components/thread/useThread'
import { Breadcrumbs, ComingSoon, NotFound } from '@/components/PageShell'
import { QuestionComments } from '@/components/QuestionComments'
import { QuestionTitle } from '@/components/QuestionTitle'
import { findChapter, neighbours, questionId, questionPath, useTopic } from '@/questions/index-data'
import type { QuestionPage as QuestionData, QuestionSummary } from '@/questions/types'
import { useFocusMode } from '@/hooks/useFocusMode'
import { markRead } from '@/learning/progress'
import { editUrl } from '@/lib/repo'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { cn } from '@/lib/utils'

type Topic = NonNullable<ReturnType<typeof useTopic>>
type Chapter = NonNullable<ReturnType<typeof findChapter>>
type Neighbour = ReturnType<typeof neighbours>['previous']

/** The topic, chapter and question the URL names, or `undefined` for each part that doesn't exist. */
function useQuestionRoute() {
  const params = useParams()
  const topic = useTopic()
  const chapter = topic && findChapter(topic, params.chapter)
  const id = topic && chapter && params.question ? questionId(topic, chapter, params.question) : undefined
  const question = chapter?.questions.find((candidate) => candidate.id === id)
  return { topic, chapter, question }
}

/** Marks the question read once its content is on screen. */
function useMarkRead(content: QuestionData | null, id: string | undefined) {
  const readableId = content !== null ? id : undefined
  const titleHtml = content?.titleHtml
  useEffect(() => {
    if (readableId && titleHtml) markRead(readableId, titleHtml)
  }, [readableId, titleHtml])
}

export function QuestionPage() {
  // The route's loader returns the question's content, or null when it has no page yet.
  const content = useLoaderData<QuestionData | null>()
  const { topic, chapter, question } = useQuestionRoute()
  useMarkRead(content, question?.id)
  if (!topic || !chapter || !question) return <NotFound what="Question" />

  // Keyed so every question starts covered, with nothing rated.
  return <Question key={question.id} topic={topic} chapter={chapter} question={question} content={content} />
}

interface QuestionProps {
  topic: Topic
  chapter: Chapter
  question: QuestionSummary
  content: QuestionData | null
}

function Question({ topic, chapter, question, content }: QuestionProps) {
  const { previous, next } = neighbours(topic, question.id)
  const followUps = content?.followUps.length ?? 0
  const thread = useThread(followUps)
  const [focused, setFocused] = useFocusMode()
  const position = chapter.questions.indexOf(question) + 1

  return (
    <>
      <div className="mx-auto flex max-w-265 items-start gap-14 px-4 py-5 sm:px-6 lg:py-8">
        <DepthMap step={thread.step} followUps={followUps} chapter={chapter} currentId={question.id} />
        <main id="main" tabIndex={-1} className="mx-auto max-w-170 min-w-0 flex-1 outline-none">
          <div className="mb-2 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div data-aside>
                <Breadcrumbs
                  crumbs={[
                    { label: topic.title, to: `/${topic.slug}` },
                    { label: chapter.title, to: `/${topic.slug}/${chapter.slug}` },
                  ]}
                />
              </div>
              <p className="-mt-3 text-sm text-muted-foreground">
                Question {position} of {chapter.questions.length}
              </p>
            </div>
            <QuestionTools focused={focused} onFocusChange={setFocused} />
          </div>
          <title>{`${question.title} · ${SITE_NAME}`}</title>
          <h1 className="text-[1.6875rem] leading-[1.22] font-bold tracking-[-0.01em] lg:text-[2.125rem] [&_code]:text-[0.88em] [&_code]:font-semibold">
            <QuestionTitle html={question.titleHtml} />
          </h1>
          {content === null ? (
            <p className="mt-4">
              <ComingSoon />
            </p>
          ) : (
            <Answer content={content} thread={thread} />
          )}
          <div data-aside>
            <PreviousNext previous={previous} next={next} />
            {content && <QuestionComments questionId={question.id} />}
          </div>
        </main>
      </div>
      {content && (
        <Dock
          questionId={question.id}
          step={thread.step}
          followUps={followUps}
          onNext={thread.next}
          onRestart={thread.open ? undefined : thread.restart}
          back={{ to: `/${topic.slug}/${chapter.slug}`, label: 'Back to the chapter' }}
          onLeaveFocus={
            focused
              ? () => {
                  setFocused(false)
                  // The pressed button goes away with focus mode; the reader stays where they were.
                  document.getElementById('main')?.focus({ preventScroll: true })
                }
              : undefined
          }
        />
      )}
    </>
  )
}

function Answer({ content, thread }: { content: QuestionData; thread: ReturnType<typeof useThread> }) {
  const atFloor = thread.step === thread.total
  return (
    <>
      <div data-aside>
        <MetaRow
          status={content.status}
          difficulty={content.difficulty}
          frequency={content.frequency}
          verified={content.verified}
          stale={content.stale}
          legacy={content.legacy}
        />
      </div>
      {/* Text selected in here can be quoted in "Suggest a fix". */}
      <div data-quotable>
        <Thread content={content} step={thread.step} landed={thread.landed} />
        <Floor shown={atFloor} lands={thread.landed === thread.total} />
        <Further content={content} covered={!atFloor} />
      </div>
      <div data-aside>
        <QuestionFooter content={content} />
      </div>
    </>
  )
}

function Floor({ shown, lands }: { shown: boolean; lands: boolean }) {
  return (
    <div data-covered={!shown || undefined} className="mt-8 text-center">
      <div aria-hidden="true" className={cn('mb-2 h-2.5 rounded-sm bg-depth-3', lands && 'floor-lands')} />
      <p role={lands ? 'status' : undefined} className="text-muted-foreground">
        That’s the floor.
      </p>
    </div>
  )
}

/** Below the floor: the long version, for those who want it. It opens by itself when a link points inside it. */
function Further({ content, covered }: { content: QuestionData; covered: boolean }) {
  const { hash } = useLocation()
  const summary = 'cursor-pointer py-3 font-heading text-lg font-semibold'
  return (
    <div data-aside data-covered={covered || undefined} className="mt-8">
      {content.deepDiveHtml && (
        <details className="border-t" open={hash === '#deep-dive' || undefined}>
          <summary className={summary}>Keep digging: how it works and the edge cases</summary>
          <section aria-labelledby="deep-dive" className="pb-4">
            <h2 id="deep-dive" className="sr-only">
              Deep dive
            </h2>
            <Html html={content.deepDiveHtml} />
          </section>
        </details>
      )}
      {content.exercises.length > 0 && (
        <details className="border-t" open={hash === '#exercises' || undefined}>
          <summary className={summary}>Try it yourself ({content.exercises.length})</summary>
          <section aria-labelledby="exercises" className="pb-4">
            <h2 id="exercises" className="sr-only">
              Exercises
            </h2>
            <Exercises questionId={content.id} exercises={content.exercises} />
          </section>
        </details>
      )}
    </div>
  )
}

function QuestionFooter({ content }: { content: QuestionData }) {
  const { pathname } = useLocation()
  return (
    <footer className="mt-10 border-t pt-4 flex flex-col gap-3 text-sm text-muted-foreground">
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <span>Sources:</span>
        {content.sources.map((source) => (
          <a key={source} href={source} className="text-link hover:text-link-hover">
            {new URL(source).hostname}
          </a>
        ))}
      </div>
      <SuggestFix key={content.id} questionId={content.id} title={content.title} pageUrl={SITE_URL + pathname}>
        <a
          href={editUrl(content.sourcePath)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-6 items-center text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Propose an edit as a pull request
        </a>
      </SuggestFix>
      <p className="text-xs">
        Both open GitHub in a new tab and need a GitHub account. Nothing is sent until you submit there.
      </p>
    </footer>
  )
}

function PreviousNext({ previous, next }: { previous: Neighbour; next: Neighbour }) {
  return (
    <nav aria-label="Previous and next question" className="mt-12 grid grid-cols-2 gap-3">
      {previous ? (
        <Link to={questionPath(previous)} className="rounded-xl border p-4 hover:bg-muted">
          <span className="block text-sm text-muted-foreground">← Previous · {previous.number}</span>
          <QuestionTitle html={previous.titleHtml} />
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link to={questionPath(next)} className="col-start-2 rounded-xl border p-4 text-right hover:bg-muted">
          <span className="block text-sm text-muted-foreground">Next · {next.number} →</span>
          <QuestionTitle html={next.titleHtml} />
        </Link>
      )}
    </nav>
  )
}
