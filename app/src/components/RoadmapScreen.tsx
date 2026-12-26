import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { Meter } from '@/components/Meter'
import { PageShell } from '@/components/PageShell'
import { RoleChips } from '@/components/RoleChips'
import { Button } from '@/components/ui/button'
import { describePath, readyQuestionCount } from '@/learning/paths'
import { readingHours } from '@/learning/effort'
import { useProgress } from '@/learning/progress'
import { allStops, pathStops, type Stop } from '@/learning/stops'
import { CONTRIBUTE_URL } from '@/lib/repo'
import type { ContentManifest, RolePath } from '@/questions/types'
import { cn } from '@/lib/utils'

function lead(path: RolePath | undefined): string {
  return path ? path.summary : 'Every topic: what you can read now, then what is coming.'
}

/** How much of a path is there to read. */
function pathLine(path: RolePath): string {
  const ready = path.steps.filter((step) => step.ready).length
  if (ready === 0) return `${describePath(path)}.`
  const total = readyQuestionCount(path)
  const hours = readingHours(total)
  return `${ready} of ${path.steps.length} steps ready · ${total} questions · about ${hours} ${hours === 1 ? 'hour' : 'hours'} of reading`
}

/** The way back to where the reader is, or why there isn't one. */
function Continue({ stops, started }: { stops: Stop[]; started: boolean }) {
  const here = stops.find((stop) => stop.here)
  if (!here)
    return (
      <p className="mt-4 text-muted-foreground">
        {stops.some((stop) => !stop.soon) ? 'You’ve read everything on this line.' : 'Nothing here is written yet.'}
      </p>
    )
  return (
    <Button asChild className="mt-4 h-auto min-h-12 rounded-xl px-5 py-2.5 text-base font-semibold whitespace-normal">
      <Link to={here.to}>
        {started ? 'Continue with' : 'Start with'} {here.title}
        <ChevronRight aria-hidden="true" />
      </Link>
    </Button>
  )
}

/** Paths and the roadmap are one screen: a line of stops, filtered by who you are preparing as. */
export function RoadmapScreen({ manifest, path }: { manifest: ContentManifest; path?: RolePath }) {
  const { read } = useProgress()
  const stops = path ? pathStops(path, read) : allStops(manifest, read)

  return (
    <PageShell crumbs={[]}>
      <h1 className="text-3xl font-bold lg:text-4xl">Roadmap</h1>
      {path && <h2 className="mt-1 text-xl font-semibold">{path.title}</h2>}
      <p className="mt-2 mb-5 text-lg text-muted-foreground">{lead(path)}</p>
      <RoleChips paths={manifest.paths} current={path?.slug ?? 'all'} />
      {path && <p className="mt-4 text-muted-foreground">{pathLine(path)}</p>}
      <Continue stops={stops} started={read.length > 0} />
      <ol className="mt-8">
        {stops.map((stop) => (
          <StopItem key={stop.key} stop={stop} />
        ))}
      </ol>
      <p className="mt-4 text-muted-foreground">
        <a href={CONTRIBUTE_URL} className="text-link underline underline-offset-4">
          Contribute a question
        </a>
      </p>
    </PageShell>
  )
}

function StopItem({ stop }: { stop: Stop }) {
  return (
    <li className="group relative">
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-6 bottom-0 left-[11px] group-last:hidden',
          stop.soon ? 'border-l-3 border-dashed border-border' : 'w-[3px] bg-border',
        )}
      />
      <Link to={stop.to} aria-current={stop.here ? 'step' : undefined} className="relative flex gap-3.5 pb-6">
        <span aria-hidden="true" className={cn('size-6 shrink-0 rounded-full border-3', NODE[nodeKind(stop)])} />
        <StopText stop={stop} />
        {!stop.soon && <ChevronRight aria-hidden="true" className="mt-1 size-4.5 shrink-0 text-muted-foreground" />}
      </Link>
    </li>
  )
}

const NODE = {
  here: 'border-link bg-link',
  open: 'border-muted-foreground bg-background',
  soon: 'border-dashed border-muted-foreground bg-background',
}

const nodeKind = ({ here, soon }: Stop): keyof typeof NODE => (here ? 'here' : soon ? 'soon' : 'open')

function StopText({ stop }: { stop: Stop }) {
  return (
    <span className="min-w-0 flex-1">
      {stop.here && <span className="block text-sm font-bold tracking-wide text-link uppercase">You are here</span>}
      <span
        className={cn(
          'block font-heading text-lg leading-snug font-semibold',
          stop.here && 'text-xl',
          stop.soon && 'text-muted-foreground',
        )}
      >
        {stop.title}
      </span>
      {stop.why && <span className="block text-muted-foreground">{stop.why}</span>}
      <span className="block text-[0.9375rem] text-muted-foreground">{stop.note}</span>
      {stop.here && <Meter read={stop.read} total={stop.total} className="mt-1.5 w-36" />}
    </span>
  )
}
