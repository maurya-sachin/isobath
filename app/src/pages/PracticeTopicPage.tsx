import { useLoaderData } from 'react-router'
import { NotFound, PageShell } from '@/components/PageShell'
import { InlineHtml } from '@/components/question/InlineHtml'
import type { loadTopic } from '@/questions/index-data'
import { Row, Rows } from '@/components/Row'
import { chapterStats } from '@/questions/stats'
import { SITE_NAME } from '@/lib/site'

/** Pick a chapter of one topic to practice. */
export function PracticeTopicPage() {
  const topic = useLoaderData<Awaited<ReturnType<typeof loadTopic>>>()
  if (!topic) return <NotFound what="Topic" />
  const stats = chapterStats(topic.chapters)
  const chapters = topic.chapters
    .map((chapter) => ({ chapter, readable: chapterStats([chapter]).readable }))
    .filter(({ readable }) => readable > 0)

  return (
    <PageShell crumbs={[{ label: 'Practice', to: '/practice' }]}>
      <title>{`Practice: ${topic.title} · ${SITE_NAME}`}</title>
      <h1 className="text-3xl font-bold lg:text-4xl">{topic.title}</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        {stats.readable} {stats.readable === 1 ? 'question' : 'questions'} in {chapters.length}{' '}
        {chapters.length === 1 ? 'chapter' : 'chapters'}. Say your answer, then check it.
      </p>
      {chapters.length === 0 ? (
        <p className="mt-8 text-muted-foreground">Nothing in this topic is published yet.</p>
      ) : (
        <Rows ordered className="mt-6">
          {chapters.map(({ chapter, readable }) => (
            <Row
              key={chapter.slug}
              to={`/practice/${topic.slug}/${chapter.slug}`}
              lead={<span className="w-7 shrink-0 text-muted-foreground tabular-nums">{chapter.number}</span>}
              title={<InlineHtml html={chapter.titleHtml} className="[&_code]:font-mono [&_code]:text-[0.93em]" />}
              right={`${readable} ${readable === 1 ? 'question' : 'questions'}`}
            />
          ))}
        </Rows>
      )}
    </PageShell>
  )
}
