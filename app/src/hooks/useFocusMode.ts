import { useEffect, useState } from 'react'
import { useShortcuts } from '@/hooks/useShortcuts'

/**
 * Focus leaves only the question and the answers (index.css hides the rest). It ends with Escape, the same button,
 * or leaving the question.
 */
export function useFocusMode() {
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    document.documentElement.toggleAttribute('data-focus', focused)
    return () => document.documentElement.removeAttribute('data-focus')
  }, [focused])
  useShortcuts(focused ? { Escape: () => setFocused(false) } : {})
  return [focused, setFocused] as const
}
