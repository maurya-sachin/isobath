import { Link, useLoaderData } from 'react-router'
import { useShaky } from '@/learning/shakyStore'
import { PageShell } from '@/components/PageShell'
import { ProgressBackup } from '@/components/ProgressBackup'
import { Row, Rows } from '@/components/Row'
import { Button } from '@/components/ui/button'
import { deckStatus, NEW_CARDS_PER_SESSION, nextDue, type Reviews } from '@/questions/review'
import { useReviews } from '@/questions/reviewStore'
import type { ContentManifest, TopicOverview } from '@/questions/types'
import { SITE_NAME } from '@/lib/site'
import { formatUntil } from '@/lib/time'
import { useHydrated } from '@/hooks/useHydrated'

interface Deck {
  topic: TopicOverview
  due: number
  unseen: number
}

const CARD = 'flex min-h-44 flex-col items-start rounded-2xl border bg-card p-5'
const CARD_TITLE = 'text-xl font-semibold'
const CARD_TEXT = 'mt-1.5 mb-4 text-muted-foreground'
const ACTION = 'mt-auto h-auto min-h-12 rounded-xl px-5 py-2.5 text-base font-semibold whitespace-normal'

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`

/** What to study next across every deck: cards due first, then cards never seen, else when the next one comes due. */
function NextUp({ decks, reviews, now }: { decks: Deck[]; reviews: Reviews; now: Date }) {
  const totalDue = decks.reduce((sum, { due }) => sum + due, 0)
  const mostDue = decks.reduce((best, deck) => (deck.due > best.due ? deck : best), decks[0])
  const mostNew = decks.reduce((best, deck) => (deck.unseen > best.unseen ? deck : best), decks[0])
  // One session's worth, not the whole backlog: a count in the hundreds reads as a debt.
  const nextNew = Math.min(mostNew.unseen, NEW_CARDS_PER_SESSION)
  // The server renders with no review history, so only look for a next due time once there is some.
  const soonest =
    Object.keys(reviews).length === 0
      ? null
      : decks
          .flatMap(({ topic }) => nextDue(topic.slug, reviews, now) ?? [])
          .sort((a, b) => a.getTime() - b.getTime())[0]

  return (
    <section aria-labelledby="next-up" className={CARD}>
      {totalDue > 0 ? (
        <>
          <h2 id="next-up" className={CARD_TITLE}>
            {plural(totalDue, 'flashcard')} due
          </h2>
          <p className={CARD_TEXT}>
            {decks
              .filter(({ due }) => due > 0)
              .map(({ topic, due }) => `${topic.title} ${due}`)
              .join(' · ')}
          </p>
          <Button asChild variant="outline" className={ACTION}>
            <Link to={`/flashcards/${mostDue.topic.slug}`}>Review now</Link>
          </Button>
        </>
      ) : nextNew > 0 ? (
        <>
          <h2 id="next-up" className={CARD_TITLE}>
            {plural(nextNew, 'new flashcard')}
          </h2>
          <p className={CARD_TEXT}>
            From {mostNew.topic.title}. Each sitting adds up to {NEW_CARDS_PER_SESSION} new cards.
          </p>
          <Button asChild variant="outline" className={ACTION}>
            <Link to={`/flashcards/${mostNew.topic.slug}`}>Start with {nextNew}</Link>
          </Button>
        </>
      ) : (
        <>
          <h2 id="next-up" className={CARD_TITLE}>
            You’re all caught up.
          </h2>
          {soonest && <p className={CARD_TEXT}>The next card is due {formatUntil(soonest, now)}.</p>}
        </>
      )}
    </section>
  )
}

/** Questions marked "Still shaky", waiting to be tried again. */
function Shaky({ count }: { count: number }) {
  return (
    <section aria-labelledby="shaky" className={CARD}>
      <h2 id="shaky" className={CARD_TITLE}>
        {count === 0 ? 'Shaky questions' : plural(count, 'shaky question')}
      </h2>
      <p className={CARD_TEXT}>
        {count === 0 ? 'Anything you mark “Still shaky” comes back here.' : 'They come back until you have them.'}
      </p>
      {/* Always present, so nothing moves when the browser's list is read after hydration. */}
      <Button asChild className={ACTION} variant={count === 0 ? 'outline' : 'default'}>
        <Link to="/practice/shaky">{count === 0 ? 'See shaky questions' : 'Practise them'}</Link>
      </Button>
    </section>
  )
}

export function PracticeHubPage() {
  const { topics } = useLoaderData<ContentManifest>()
  const reviews = useReviews()
  const shaky = useShaky()
  const practisable = topics.filter((topic) => topic.stats.readable > 0)
  const hydrated = useHydrated()
  const now = new Date()
  const decks: Deck[] = topics
    .filter((topic) => topic.flashcardCount > 0)
    .map((topic) => ({ topic, ...deckStatus(topic.slug, topic.flashcardCount, reviews, now) }))

  return (
    <PageShell crumbs={[]} wide>
      <title>{`Practice · ${SITE_NAME}`}</title>
      <h1 className="text-3xl font-bold lg:text-4xl">Practice</h1>
      <p className="mt-2 max-w-xl text-lg text-muted-foreground">Say your answer out loud, then check it.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Shaky count={shaky.length} />
        {decks.length > 0 &&
          (hydrated ? (
            <NextUp decks={decks} reviews={reviews} now={now} />
          ) : (
            // Review history is browser-only: reserve the card's space and fill it after hydration.
            <section aria-busy="true" className={CARD} />
          ))}
      </div>

      <section aria-labelledby="practice-questions" className="mt-10">
        <h2 id="practice-questions" className="mb-3 text-xl font-semibold">
          By topic
        </h2>
        {practisable.length === 0 ? (
          <p className="text-muted-foreground">
            Nothing is published to practise yet.{' '}
            <Link to="/roadmap" className="text-link underline">
              See the roadmap
            </Link>
          </p>
        ) : (
          <Rows>
            {practisable.map(({ slug, title, stats }) => (
              <Row key={slug} to={`/practice/${slug}`} title={title} sub={plural(stats.readable, 'question')} />
            ))}
          </Rows>
        )}
      </section>

      <section id="flashcards" aria-labelledby="practice-flashcards" className="mt-10">
        <h2 id="practice-flashcards" className="mb-3 text-xl font-semibold">
          Flashcard decks
        </h2>
        {decks.length === 0 ? (
          <p className="text-muted-foreground">No flashcard decks yet.</p>
        ) : (
          <Rows>
            {decks.map(({ topic, due, unseen }) => (
              <Row
                key={topic.slug}
                to={`/flashcards/${topic.slug}`}
                title={topic.title}
                right={
                  hydrated &&
                  ([due > 0 && `${due} due`, unseen > 0 && `${Math.min(unseen, NEW_CARDS_PER_SESSION)} new`]
                    .filter(Boolean)
                    .join(', ') ||
                    'Nothing due')
                }
              />
            ))}
          </Rows>
        )}
      </section>

      <ProgressBackup />
    </PageShell>
  )
}
