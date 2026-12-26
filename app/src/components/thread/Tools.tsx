import { useEffect, useState } from 'react'
import { Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-react'
import { setAppearance, useAppearance } from '@/appearance/appearanceStore'
import { Button } from '@/components/ui/button'
import { useHydrated } from '@/hooks/useHydrated'
import { useShortcuts } from '@/hooks/useShortcuts'
import { playSound } from '@/lib/sound'

/**
 * Focus leaves only the question and the answers (index.css hides the rest). It ends with Escape, the same button,
 * or leaving the question.
 */
function useFocusMode() {
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    document.documentElement.toggleAttribute('data-focus', focused)
    return () => document.documentElement.removeAttribute('data-focus')
  }, [focused])
  useShortcuts(focused ? { Escape: () => setFocused(false) } : {})
  return [focused, setFocused] as const
}

/** The two switches over a question: focus, and the soft sounds. */
export function QuestionTools() {
  const [focused, setFocused] = useFocusMode()
  const appearance = useAppearance()
  const sound = appearance.sound === 'on'
  // Both need scripts and, for the sound, this browser's saved choice.
  if (!useHydrated()) return <div className="h-11 print:hidden" />

  return (
    <div className="flex h-11 shrink-0 gap-1.5 print:hidden">
      <Button variant="outline" className="h-11 rounded-lg" aria-pressed={focused} onClick={() => setFocused(!focused)}>
        {focused ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
        Focus
      </Button>
      <Button
        variant="outline"
        className="size-11 rounded-lg"
        aria-pressed={sound}
        aria-label="Soft sounds"
        onClick={() => {
          setAppearance({ ...appearance, sound: sound ? 'off' : 'on' })
          playSound('had')
        }}
      >
        {sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
      </Button>
    </div>
  )
}
