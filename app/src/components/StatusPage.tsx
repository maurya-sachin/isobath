import type { ReactNode } from 'react'
import { BrokenArt, NoFloorArt } from '@/components/art'
import { PageShell } from '@/components/PageShell'
import { SITE_NAME } from '@/lib/site'

/** The shared look of the not-found and error pages: a drawing, a heading, one sentence and the next steps. */
export function StatusPage({
  broken = false,
  title,
  message,
  children,
}: {
  /** Something failed to load, rather than leads nowhere. */
  broken?: boolean
  title: string
  message: string
  children: ReactNode
}) {
  return (
    <PageShell crumbs={[]}>
      <title>{`${title} · ${SITE_NAME}`}</title>
      <div className="py-6 text-center">
        {broken ? <BrokenArt /> : <NoFloorArt />}
        <h1 className="mt-3 text-3xl font-bold">{title}</h1>
        <p className="mx-auto mt-3 max-w-prose text-lg text-muted-foreground">{message}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">{children}</div>
      </div>
    </PageShell>
  )
}
