import { useEffect, type RefObject } from 'react'

export function useVisualViewport(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const viewport = window.visualViewport
    const element = ref.current
    if (!enabled || !viewport || !element) return
    const update = () => {
      element.style.setProperty('--sheet-height', `${viewport.height}px`)
      element.style.setProperty('--keyboard-inset', `${Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px`)
    }
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    }
  }, [ref, enabled])
}
