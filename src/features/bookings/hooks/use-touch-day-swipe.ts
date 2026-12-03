import { useRef, type PointerEvent, type MouseEvent } from 'react'

export function useTouchDaySwipe(enabled: boolean, navigate: (days: number) => void) {
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null)
  const suppressClick = useRef(false)

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      suppressClick.current = false
      if (!enabled || !event.isPrimary || event.pointerType !== 'touch'
        || event.clientX < 24 || event.clientX > window.innerWidth - 24) return
      gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    },
    onPointerCancel() { gesture.current = null },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const start = gesture.current
      gesture.current = null
      if (!start || start.id !== event.pointerId) return
      const x = event.clientX - start.x
      const y = event.clientY - start.y
      if (Math.abs(x) < 56 || Math.abs(x) < Math.abs(y) * 1.5) return
      suppressClick.current = true
      navigate(x < 0 ? 1 : -1)
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (!suppressClick.current || event.detail === 0) return
      suppressClick.current = false
      event.preventDefault()
      event.stopPropagation()
    },
  }
}
