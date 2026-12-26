import { SpeakIcon } from '@/components/art'

/** Stands where an answer will be, asking the reader to try first. */
export function Cover({ children }: { children: string }) {
  return (
    <p
      data-cover
      className="flex items-start gap-3 rounded-xl border-2 border-dashed border-input px-4 py-5 text-muted-foreground"
    >
      <SpeakIcon />
      <span className="flex-1">{children}</span>
    </p>
  )
}
