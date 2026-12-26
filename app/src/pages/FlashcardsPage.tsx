import { useState, type Ref } from 'react'
import { Link, useLoaderData } from 'react-router'
import { InlineHtml } from '@/components/question/InlineHtml'
import { NotFound, PageShell } from '@/components/PageShell'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/Kbd'
import { SessionDone, SessionPage } from '@/components/SessionLayout'
import { DOCK_BUTTON, DockBar } from '@/components/thread/DockBar'
import { track } from '@/analytics/analytics'
import { flashcardRate, flashcardSessionFinish } from '@/analytics/analyticsEvents'
import { SITE_NAME } from '@/lib/site'
import { formatInterval, formatUntil } from '@/lib/time'
import { useSessionFocus } from '@/hooks/useSessionFocus'
import { useShortcuts } from '@/hooks/useShortcuts'
import type { loadFlashcards } from '@/questions/index-data'
import { deckStatus, dueQueue, NEW_CARDS_PER_SESSION, nextDue, previewIntervals } from '@/questions/review'
import { loadReviews, recordRating } from '@/questions/reviewStore'
import type { Flashcard } from '@/questions/types'
import { Rating, type Grade } from 'ts-fsrs'

const CODE_STYLE = '[&_code]:font-mono [&_code]:text-[0.9em]'
const ACTION = 'h-12 rounded-xl px-5 text-base font-semibold'

type Counts = Record<'again' | 'hard' | 'good' | 'easy', number>
const RATINGS: { label: string; key: string; grade: Grade; count: keyof Counts }[] = [
  { label: 'Again', key: '1', grade: Rating.Again, count: 'again' },
  { label: 'Hard', key: '2', grade: Rating.Hard, count: 'hard' },
  { label: 'Good', key: '3', grade: Rating.Good, count: 'good' },
  { label: 'Easy', key: '4', grade: Rating.Easy, count: 'easy' },
]

type Reviews = ReturnType<typeof loadReviews>
type RateCard = (grade: Grade, count: keyof Counts) => void

/** Space or Enter shows the answer; once shown, 1–4 rate the card. A finished session has no shortcuts. */
function shortcutsFor(hasCard: boolean, revealed: boolean, rate: RateCard, reveal: () => void) {
  if (!hasCard) return {}
  if (!revealed) return { ' ': reveal, Enter: reveal }
  return Object.fromEntries(RATINGS.map(({ key, grade, count }) => [key, () => rate(grade, count)]))
}

function Session({
  topic,
  cards,
  round,
  onNextRound,
}: {
  topic: string
  cards: Flashcard[]
  /** Zero-based; each "Study more" starts the next one. */
  round: number
  onNextRound: () => void
}) {
  const [reviews, setReviews] = useState(loadReviews)
  const [queue, setQueue] = useState(() => dueQueue(cards, reviews, new Date()))
  const [revealed, setRevealed] = useState(false)
  const [counts, setCounts] = useState<Counts>({ again: 0, hard: 0, good: 0, easy: 0 })
  const rated = counts.again + counts.hard + counts.good + counts.easy
  const card = queue[0]
  const { promptRef, answerRef, doneRef } = useSessionFocus<HTMLHeadingElement, HTMLElement>(
    rated,
    revealed,
    !card,
    round > 0,
  )

  const rate: RateCard = (grade, count) => {
    setReviews(recordRating(reviews, card.id, grade, new Date()))
    // A card you missed comes round again in this sitting.
    const nextQueue = grade === Rating.Again ? [...queue.slice(1), card] : queue.slice(1)
    setQueue(nextQueue)
    track(flashcardRate(topic, count, !reviews[card.id]))
    if (nextQueue.length === 0) track(flashcardSessionFinish(topic, rated + 1, round + 1))
    setCounts({ ...counts, [count]: counts[count] + 1 })
    setRevealed(false)
  }
  const reveal = () => setRevealed(true)

  useShortcuts(shortcutsFor(Boolean(card), revealed, rate, reveal))

  if (!card) {
    return (
      <SessionSummary
        topic={topic}
        cardCount={cards.length}
        reviews={reviews}
        counts={counts}
        rated={rated}
        doneRef={doneRef}
        onNextRound={onNextRound}
      />
    )
  }

  return (
    <SessionPage
      title="Flashcards"
      done={rated}
      total={rated + queue.length}
      progressLabel="Cards reviewed"
      dock={
        <DockBar>
          {revealed ? (
            <RatingButtons intervals={previewIntervals(reviews, card.id, new Date())} onRate={rate} />
          ) : (
            <Button className={DOCK_BUTTON} aria-keyshortcuts="Space" onClick={reveal}>
              Check my answer
              <Kbd>Space</Kbd>
            </Button>
          )}
        </DockBar>
      }
    >
      <CardFace card={card} revealed={revealed} promptRef={promptRef} answerRef={answerRef} />
    </SessionPage>
  )
}

interface SessionSummaryProps {
  topic: string
  cardCount: number
  reviews: Reviews
  counts: Counts
  rated: number
  doneRef: Ref<HTMLHeadingElement>
  onNextRound: () => void
}

function SessionSummary({ topic, cardCount, reviews, counts, rated, doneRef, onNextRound }: SessionSummaryProps) {
  const now = new Date()
  const next = nextDue(topic, reviews, now)
  const { unseen } = deckStatus(topic, cardCount, reviews, now)
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <SessionDone
        title={rated === 0 ? 'Nothing is due' : 'Done for today.'}
        headingRef={doneRef}
        actions={
          <>
            {unseen > 0 && (
              <Button variant="outline" className={ACTION} onClick={onNextRound}>
                Study {Math.min(unseen, NEW_CARDS_PER_SESSION)} more
              </Button>
            )}
            <Button asChild className={ACTION}>
              <Link to="/practice">Back to practice</Link>
            </Button>
          </>
        }
      >
        {rated > 0 && <ReviewTally rated={rated} counts={counts} />}
        <p className="mt-2">{next ? `The next card is due ${formatUntil(next, now)}.` : 'No cards are scheduled.'}</p>
        {unseen > 0 && (
          <p className="mt-1">
            {unseen} new {unseen === 1 ? 'card' : 'cards'} left.
          </p>
        )}
      </SessionDone>
    </main>
  )
}

function ReviewTally({ rated, counts }: { rated: number; counts: Counts }) {
  return (
    <p>
      {rated} {rated === 1 ? 'review' : 'reviews'}: {counts.again} again, {counts.hard} hard, {counts.good} good,{' '}
      {counts.easy} easy.
    </p>
  )
}

interface CardFaceProps {
  card: Flashcard
  revealed: boolean
  promptRef: Ref<HTMLHeadingElement>
  answerRef: Ref<HTMLElement>
}

function CardFace({ card, revealed, promptRef, answerRef }: CardFaceProps) {
  return (
    <div className="flex min-h-80 flex-col rounded-2xl border bg-card px-5 py-7">
      <h1
        ref={promptRef}
        tabIndex={-1}
        className="text-[1.3125rem] leading-snug font-semibold outline-none sm:text-2xl"
      >
        <InlineHtml html={card.frontHtml} className={CODE_STYLE} />
      </h1>
      {revealed && (
        <div className="lands">
          <hr className="my-5" />
          <section ref={answerRef} tabIndex={-1} aria-label="Answer" className="text-lg leading-relaxed outline-none">
            <InlineHtml html={card.backHtml} className={CODE_STYLE} />
          </section>
          <Link to={`/${card.question}`} className="mt-4 inline-block font-semibold text-link underline">
            Open the full question
          </Link>
        </div>
      )}
    </div>
  )
}

function RatingButtons({ intervals, onRate }: { intervals: ReturnType<typeof previewIntervals>; onRate: RateCard }) {
  const now = new Date()
  return (
    <>
      <p className="w-full text-center text-muted-foreground">How well did you know it?</p>
      <div className="grid w-full grid-cols-2 gap-2 min-[22rem]:grid-cols-4">
        {RATINGS.map(({ label, key, grade, count }) => (
          <Button
            key={label}
            variant="outline"
            className="h-auto min-h-14 flex-col gap-0 rounded-xl px-1 py-2 text-base"
            aria-keyshortcuts={key}
            onClick={() => onRate(grade, count)}
          >
            {label}
            <span className="text-xs font-normal text-muted-foreground">
              <span className="sr-only">, next in </span>
              {formatInterval(intervals[grade], now)}
            </span>
          </Button>
        ))}
      </div>
    </>
  )
}

export function FlashcardsPage() {
  const { topic, cards } = useLoaderData<Awaited<ReturnType<typeof loadFlashcards>>>()
  const [round, setRound] = useState(0)
  if (!topic) return <NotFound what="Topic" />

  return (
    <>
      <title>{`Flashcards: ${topic.title} · ${SITE_NAME}`}</title>
      {cards.length === 0 ? (
        <PageShell crumbs={[{ label: 'Practice', to: '/practice' }]}>
          <p className="text-muted-foreground">This topic has no flashcards yet.</p>
        </PageShell>
      ) : (
        // Keyed so moving between topics, or starting the next round, begins a fresh session.
        <Session
          key={`${topic.slug}-${round}`}
          topic={topic.slug}
          cards={cards}
          round={round}
          onNextRound={() => setRound(round + 1)}
        />
      )}
    </>
  )
}
