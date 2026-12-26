import { useLoaderData, useParams } from 'react-router'
import { NotFound } from '@/components/PageShell'
import { RoadmapScreen } from '@/components/RoadmapScreen'
import type { ContentManifest } from '@/questions/types'
import { SITE_NAME } from '@/lib/site'

export function PathPage() {
  const { slug } = useParams()
  const manifest = useLoaderData<ContentManifest>()
  const path = manifest.paths.find((candidate) => candidate.slug === slug)
  if (!path) return <NotFound what="Path" />

  return (
    <>
      <title>{`${path.title} · ${SITE_NAME}`}</title>
      <RoadmapScreen manifest={manifest} path={path} />
    </>
  )
}
