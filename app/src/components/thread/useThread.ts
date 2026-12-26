import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useAppearance } from '@/appearance/appearanceStore'
import { useHydrated } from '@/hooks/useHydrated'
import { floorStep, revealedId } from '@/questions/thread'
import { playSound } from '@/lib/sound'

/** A link to a part of the page, such as `#pitfalls`, must land on something visible. */
const namesAPart = (hash: string) => hash.length > 1 && hash !== '#main'

/**
 * How far the reader has opened the question. `step` is everything, whatever was pressed, when they asked to see
 * answers at once or followed a link to a part of the page. `landed` is the step the last press opened, to animate
 * and focus it; `null` when nothing was pressed.
 */
export function useThread(followUps: number) {
  const [pressed, setPressed] = useState(0)
  const { answers } = useAppearance()
  const hydrated = useHydrated()
  const { hash } = useLocation()
  const total = floorStep(followUps)
  const open = answers === 'open' || (hydrated && namesAPart(hash))
  const step = open ? total : pressed
  const landed = !open && pressed > 0 ? pressed : null
  const focused = useRef(0)

  useEffect(() => {
    if (landed === null || focused.current === landed) return
    focused.current = landed
    const target = document.getElementById(revealedId(landed) ?? '')
    target?.focus({ preventScroll: true })
    // `behavior: 'auto'` follows the CSS, so the reduced-motion rules decide whether it glides.
    target?.scrollIntoView({ block: 'start' })
  }, [landed])

  function next() {
    const following = Math.min(pressed + 1, total)
    setPressed(following)
    playSound(following === total ? 'floor' : 'open')
  }

  function restart() {
    focused.current = 0
    setPressed(0)
    window.scrollTo(0, 0)
  }

  return { step, total, landed, open, next, restart }
}
