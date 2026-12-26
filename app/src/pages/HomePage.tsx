import { Link, useLoaderData } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { DigArt, SpeakIcon } from '@/components/art'
import { PageShell } from '@/components/PageShell'
import { QuestionTitle } from '@/components/QuestionTitle'
import { RoleChips } from '@/components/RoleChips'
import { TopicGlyph } from '@/components/TopicGlyph'
import { Button } from '@/components/ui/button'
import { questionPath } from '@/questions/index-data'
import type { ContentManifest, TopicOverview } from '@/questions/types'
import { useProgress } from '@/learning/progress'
import { useShaky } from '@/learning/shakyStore'
import { useHydrated } from '@/hooks/useHydrated'
import { SITE_NAME, TAGLINE } from '@/lib/site'

const ACTION = 'h-12 rounded-xl px-5 text-base font-semibold'
const CARD = 'flex flex-col items-start rounded-2xl border bg-card p-5'

type StartQuestion = NonNullable<ContentManifest['paths'][number]['start']>

export function HomePage() {
  const { topics, paths } = useLoaderData<ContentManifest>()
  const { read, last, lastTitleHtml } = useProgress()
  // The server, and the first client render, show the first visit: progress lives in this browser.
  const hydrated = useHydrated()
  const returning = hydrated && last && lastTitleHtml ? { id: last, titleHtml: lastTitleHtml } : null
  // Topics with something to read: published or draft questions.
  const available = topics.filter((topic) => topic.stats.readable > 0)
  const start = paths.find((path) => path.start)?.start ?? null

  return (
    <PageShell crumbs={[]} wide>
      <title>{`${SITE_NAME}: ${TAGLINE}`}</title>
      {returning ? <WelcomeBack last={returning} /> : <FirstVisit start={start} />}

      <section aria-labelledby="roles" className="mt-10">
        <h2 id="roles" className="mb-3 text-xl font-semibold">
          What are you preparing as?
        </h2>
        <RoleChips paths={paths} />
      </section>

      {available.length > 0 && (
        <section aria-labelledby="topics" className="mt-10">
          <h2 id="topics" className="mb-3 text-xl font-semibold">
            Topics
          </h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,8.5rem),1fr))] gap-3 lg:grid-cols-3">
            {available.map((topic) => (
              <TopicCard key={topic.slug} topic={topic} read={read} />
            ))}
          </ul>
          <Link to="/roadmap" className="mt-4 inline-block font-semibold text-link underline underline-offset-4">
            See every topic on the roadmap
          </Link>
        </section>
      )}
    </PageShell>
  )
}

function FirstVisit({ start }: { start: StartQuestion | null }) {
  return (
    <>
      <section className="flex flex-col gap-6 lg:flex-row lg:items-center lg:py-6">
        <div className="flex-1">
          <h1 className="text-[2.5rem] leading-[1.08] font-bold tracking-[-0.01em] lg:text-6xl">
            Say it out loud.
            <br />
            Then ask why.
          </h1>
          <p className="mt-4 max-w-lg text-xl text-muted-foreground">
            Interview questions for software engineers. Answer first, then keep digging until you hit the floor.
          </p>
          {start && (
            <Button asChild className={`mt-5 ${ACTION}`}>
              <Link to={questionPath(start)}>
                Try your first question
                <ChevronRight aria-hidden="true" />
              </Link>
            </Button>
          )}
        </div>
        <div className="flex-1">
          <DigArt />
        </div>
      </section>
      {start && (
        <section aria-labelledby="taste" className="mt-8 border-l-6 border-depth-2 pl-4">
          <h2 id="taste" className="font-sans text-muted-foreground">
            A taste
          </h2>
          <p className="mt-1 mb-3 font-heading text-xl font-semibold">
            <Link to={questionPath(start)} className="hover:text-link">
              <QuestionTitle html={start.titleHtml} />
            </Link>
          </p>
          <p className="flex items-start gap-3 rounded-xl border-2 border-dashed border-input px-4 py-4 text-muted-foreground">
            <SpeakIcon />
            <span className="flex-1">Say your answer, then check it.</span>
          </p>
        </section>
      )}
    </>
  )
}

function WelcomeBack({ last }: { last: { id: string; titleHtml: string } }) {
  const shaky = useShaky()
  return (
    <>
      <h1 className="text-3xl font-bold lg:text-4xl">Welcome back.</h1>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className={CARD}>
          <p className="text-muted-foreground">Pick up where you left off</p>
          <p className="mt-1 mb-4 font-heading text-xl font-semibold">
            <QuestionTitle html={last.titleHtml} />
          </p>
          <Button asChild className={`mt-auto ${ACTION}`}>
            <Link to={questionPath(last)}>Go again</Link>
          </Button>
        </div>
        <div className={CARD}>
          <p className="text-muted-foreground">Practice</p>
          <p className="mt-1 mb-4 font-heading text-xl font-semibold">
            {shaky.length === 0
              ? 'Nothing is shaky.'
              : shaky.length === 1
                ? '1 shaky one is waiting.'
                : `${shaky.length} shaky ones are waiting.`}
          </p>
          <Button asChild variant="outline" className={`mt-auto ${ACTION}`}>
            <Link to={shaky.length === 0 ? '/practice' : '/practice/shaky'}>
              {shaky.length === 0 ? 'Go to practice' : 'Practise them'}
            </Link>
          </Button>
        </div>
      </div>
    </>
  )
}

function TopicCard({ topic, read }: { topic: TopicOverview; read: readonly string[] }) {
  const readHere = read.filter((id) => id.startsWith(`${topic.slug}/`)).length
  return (
    <li>
      <Link
        to={`/${topic.slug}`}
        className="flex h-full flex-col rounded-2xl border bg-card p-3.5 hover:border-link lg:p-4.5"
      >
        <TopicGlyph slug={topic.slug} />
        <span className="font-heading text-lg leading-snug font-semibold">{topic.title}</span>
        <span className="text-[0.9375rem] text-muted-foreground">
          {topic.stats.readable} questions{readHere > 0 && ` · ${readHere} read`}
        </span>
        <span aria-hidden="true" className="mt-auto flex flex-col gap-[3px] pt-3.5">
          <span className="h-1 w-full rounded-sm bg-depth-1" />
          <span className="h-1 w-[72%] rounded-sm bg-depth-2" />
          <span className="h-1 w-[44%] rounded-sm bg-depth-3" />
        </span>
      </Link>
    </li>
  )
}
