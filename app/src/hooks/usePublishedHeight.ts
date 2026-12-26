import { useEffect, type RefObject } from 'react'

/**
 * Publishes an element's height as a custom property on <html>. CSS uses it to keep anchors and focused elements
 * scrolled clear of the bars stuck to the top and bottom of the window, which grow with large text.
 */
export function usePublishedHeight(element: RefObject<HTMLElement | null>, property: string): void {
  useEffect(() => {
    const node = element.current
    if (!node) return
    const publish = () => document.documentElement.style.setProperty(property, `${node.offsetHeight}px`)
    publish()
    const observer = new ResizeObserver(publish)
    observer.observe(node)
    return () => {
      observer.disconnect()
      document.documentElement.style.removeProperty(property)
    }
  }, [element, property])
}
