import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Check, Minimize2, RotateCcw } from 'lucide-react'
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
  /** Set in focus mode: the switch at the top of the question has scrolled out of reach. */
  onLeaveFocus?: () => void
}

/** The one main button, at the bottom where a thumb reaches it. At the floor it asks how the answer went. */
export function Dock({ step, followUps, onNext, onLeaveFocus, ...floor }: DockProps) {
  const label = nextLabel(step, followUps)
  return (
    <DockBar>
      {label !== null ? (
        <Button className={DOCK_BUTTON} onClick={onNext}>
          {label}
        </Button>
      ) : (
        <AtFloor {...floor} />
      )}
      {onLeaveFocus && (
        <Button variant="outline" className="size-12 rounded-xl" aria-label="Leave focus" onClick={onLeaveFocus}>
          <Minimize2 aria-hidden="true" />
        </Button>
      )}
    </DockBar>
  )
}

const resultLine = (rated: 'had' | 'shaky', unsaved: boolean): string => {
  if (unsaved) return "I couldn't save that on this device. Your answer still counts."
  return rated === 'had' ? 'Good. That one is yours.' : "Fine. You'll see it again in practice."
}

/** Rate the answer, then go on. It leaves with the floor, so going again starts unrated. */
function AtFloor({ questionId, onRestart, back }: Pick<DockProps, 'questionId' | 'onRestart' | 'back'>) {
  const [rated, setRated] = useState<'had' | 'shaky' | null>(null)
  const [unsaved, setUnsaved] = useState(false)
  const status = useRef<HTMLParagraphElement>(null)

  // The pressed button is gone, so focus moves to what it led to.
  useEffect(() => {
    if (rated !== null) status.current?.focus({ preventScroll: true })
  }, [rated])

  function rate(had: boolean) {
    setUnsaved(!recordShaky(questionId, had))
    setRated(had ? 'had' : 'shaky')
    playSound(had ? 'had' : 'again')
  }

  return (
    <>
      <div className="flex w-full items-center justify-center gap-3">
        {rated !== null && (rated === 'had' ? <HadArt /> : <AgainArt />)}
        {/* One element from the question to the result: a status is announced when its text changes. */}
        <p ref={status} role="status" tabIndex={-1} className="text-center text-muted-foreground outline-none">
          {rated === null ? 'Could you have said that?' : resultLine(rated, unsaved)}
        </p>
      </div>
      {rated === null ? (
        <>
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
          {onRestart && (
            <Button variant="outline" className={DOCK_BUTTON} onClick={onRestart}>
              Go again
            </Button>
          )}
          <Button asChild className={DOCK_BUTTON}>
            <Link to={back.to}>{back.label}</Link>
          </Button>
        </>
      )}
    </>
  )
}
