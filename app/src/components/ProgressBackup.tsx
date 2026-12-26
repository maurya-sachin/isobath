import { useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { loadReviews, saveReviews } from '@/questions/reviewStore'
import { createBackup, mergeBackup, parseBackup } from '@/learning/backup'
import { replaceProgress, useProgress } from '@/learning/progress'
import { loadShakyIds, saveShaky } from '@/learning/shakyStore'
import { cn } from '@/lib/utils'

/** Download and restore the learner's progress; this browser is the only place it is kept. */
const MAX_BACKUP_BYTES = 5 * 1024 * 1024

export function ProgressBackup({ className = 'mt-16 border-t pt-10' }: { className?: string }) {
  const heading = useId()
  const progress = useProgress()
  const fileInput = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')

  function download() {
    const now = new Date()
    const blob = new Blob(
      [JSON.stringify(createBackup({ progress, reviews: loadReviews(), shaky: loadShakyIds() }, now), null, 2)],
      {
        type: 'application/json',
      },
    )
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `whyfloor-progress-${now.toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setMessage('Progress downloaded.')
  }

  async function restore(file: File) {
    if (file.size > MAX_BACKUP_BYTES) {
      setMessage('This file is too large to be a progress backup.')
      return
    }
    try {
      const current = { progress, reviews: loadReviews(), shaky: loadShakyIds() }
      const merged = mergeBackup(current, parseBackup(await file.text()))
      const progressStored = replaceProgress(merged.progress)
      const reviewsStored = saveReviews(merged.reviews)
      const shakyStored = saveShaky(merged.shaky)
      if (![progressStored, reviewsStored, shakyStored].every(Boolean)) {
        setMessage("Imported for this visit only: this browser's storage is full or blocked.")
        return
      }
      const read = merged.progress.read.length
      const reviewed = Object.keys(merged.reviews).length
      setMessage(
        `Progress imported: ${read} ${read === 1 ? 'question' : 'questions'} read, ${reviewed} ${reviewed === 1 ? 'card' : 'cards'} reviewed, ${merged.shaky.length} shaky.`,
      )
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The file could not be read.')
    }
  }

  return (
    <section aria-labelledby={heading} className={cn(className)}>
      <h2 id={heading} className="text-base font-semibold">
        Your progress
      </h2>
      <p className="mt-2 max-w-xl text-sm text-muted-foreground">
        Reading progress, shaky questions and flashcard history live only in this browser. Download a copy to keep them,
        or to move them to another device; importing adds to what is here.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={download}>
          Download progress
        </Button>
        <Button variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
          Import progress
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = '' // so choosing the same file again still fires
            if (file) void restore(file)
          }}
        />
      </div>
      <p role="status" className="mt-3 text-sm text-muted-foreground">
        {message}
      </p>
    </section>
  )
}
