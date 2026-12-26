import { useState } from 'react'
import { Link } from 'react-router'
import { Check, RotateCcw } from 'lucide-react'
import { AgainArt, HadArt } from '@/components/art'
import { DOCK_BUTTON, DockBar } from '@/components/thread/DockBar'
import { Button } from '@/components/ui/button'
import { recordShaky } from '@/learning/shakyStore'
import { playSound } from '@/lib/sound'
import { nextLabel } from '@/questions/thread'

interface DockProps {
  questionId: string
  step: number
  followUps: number
  onNext: () => void
  /** Absent when answers are shown at once, where there is nothing to cover again. */
  onRestart?: () => void
  back: { to: string; label: string }
}

/** The one main button, at the bottom where a thumb reaches it. At the floor it asks how the answer went. */
export function Dock({ questionId, step, followUps, onNext, onRestart, back }: DockProps) {
  const [rated, setRated] = useState<'had' | 'shaky' | null>(null)
  const [unsaved, setUnsaved] = useState(false)
  const label = nextLabel(step, followUps)

  function rate(had: boolean) {
    setUnsaved(!recordShaky(questionId, had))
    setRated(had ? 'had' : 'shaky')
    playSound(had ? 'had' : 'again')
  }

  return (
    <DockBar>
      {label !== null ? (
        <Button className={DOCK_BUTTON} onClick={onNext}>
          {label}
        </Button>
      ) : rated === null ? (
        <>
          <p className="w-full text-center text-muted-foreground">Could you have said that?</p>
          <Button variant="outline" className={DOCK_BUTTON} onClick={() => rate(false)}>
            <RotateCcw aria-hidden="true" />
            Still shaky
          </Button>
          <Button className={DOCK_BUTTON} onClick={() => rate(true)}>
            <Check aria-hidden="true" />I had it
          </Button>
        </>
      ) : (
        <>
          <div className="flex w-full items-center justify-center gap-3">
            {rated === 'had' ? <HadArt /> : <AgainArt />}
            <p role="status" className="text-muted-foreground">
              {unsaved
                ? "I couldn't save that on this device. Your answer still counts."
                : rated === 'had'
                  ? 'Good. That one is yours.'
                  : "Fine. You'll see it again in practice."}
            </p>
          </div>
          {onRestart && (
            <Button
              variant="outline"
              className={DOCK_BUTTON}
              onClick={() => {
                setRated(null)
                onRestart()
              }}
            >
              Go again
            </Button>
          )}
          <Button asChild className={DOCK_BUTTON}>
            <Link to={back.to}>{back.label}</Link>
          </Button>
        </>
      )}
    </DockBar>
  )
}
