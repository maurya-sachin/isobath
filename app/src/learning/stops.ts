// The roadmap as one line of stops, for a role's path or for everything.

import type { ContentManifest, RolePath } from '../questions/types.ts'
import { orderTrack } from '../questions/roadmap.ts'
import { stepKey, stepLabel, stepPath, stepProgress } from './paths.ts'

export interface Stop {
  key: string
  title: string
  to: string
  /** Why it comes up on this path; empty when showing everything. */
  why: string
  /** Nothing to read here yet. */
  soon: boolean
  /** Where the reader is: the first stop with something left to read. */
  here: boolean
  read: number
  total: number
  note: string
}

type Draft = Omit<Stop, 'here' | 'note'> & { started: boolean }

function finish(drafts: Draft[]): Stop[] {
  const here = drafts.find((stop) => !stop.soon && stop.read < stop.total)?.key
  return drafts.map(({ started, ...stop }) => ({
    ...stop,
    here: stop.key === here,
    note: stop.soon
      ? started
        ? 'Being written'
        : 'Coming soon'
      : stop.read > 0
        ? `${stop.read} of ${stop.total} read`
        : `${stop.total} ${stop.total === 1 ? 'question' : 'questions'}`,
  }))
}

export function pathStops(path: RolePath, read: readonly string[]): Stop[] {
  return finish(
    path.steps.map((step) => ({
      key: stepKey(step),
      title: stepLabel(step),
      to: stepPath(step),
      why: step.why,
      soon: !step.ready,
      started: step.started,
      ...(step.ready ? stepProgress(step, read) : { read: 0, total: 0 }),
    })),
  )
}

/** Every topic: what can be read now, in the order the longest path takes them, then what is coming. */
export function allStops({ topics, paths }: ContentManifest, read: readonly string[]): Stop[] {
  const drafts = orderTrack(topics, paths).map((topic): Draft => {
    const total = topic.stats.readable
    const readHere = read.filter((id) => id.startsWith(`${topic.slug}/`)).length
    return {
      key: topic.slug,
      title: topic.title,
      to: `/${topic.slug}`,
      why: '',
      soon: total === 0,
      started: topic.chapterCount > 0,
      read: Math.min(readHere, total),
      total,
    }
  })
  return finish([...drafts.filter((stop) => !stop.soon), ...drafts.filter((stop) => stop.soon)])
}
