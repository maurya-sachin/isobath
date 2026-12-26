import { useLoaderData } from 'react-router'
import { RoadmapScreen } from '@/components/RoadmapScreen'
import type { ContentManifest } from '@/questions/types'
import { SITE_NAME } from '@/lib/site'

export function RoadmapPage() {
  const manifest = useLoaderData<ContentManifest>()
  return (
    <>
      <title>{`Roadmap · ${SITE_NAME}`}</title>
      <RoadmapScreen manifest={manifest} />
    </>
  )
}
