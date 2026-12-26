import { useLoaderData } from 'react-router'
import { RoadmapScreen } from '@/components/RoadmapScreen'
import type { ContentManifest } from '@/questions/types'
import { SITE_NAME } from '@/lib/site'

/** The old list of paths now opens the roadmap. */
export function PathsPage() {
  const manifest = useLoaderData<ContentManifest>()
  return (
    <>
      <title>{`Paths · ${SITE_NAME}`}</title>
      <RoadmapScreen manifest={manifest} />
    </>
  )
}
