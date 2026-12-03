import { useRef, type PointerEvent } from 'react'

export function SheetHandle({ onDismiss, disabled }: { onDismiss: () => void; disabled?: boolean }) {
  const start = useRef<number | null>(null)
  const swiped = useRef(false)

  function begin(event: PointerEvent<HTMLButtonElement>) {
    swiped.current = false
    if (event.pointerType !== 'touch') return
    start.current = event.clientY
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  return <button type="button" className="sheet-handle"
    aria-label="Свернуть панель" disabled={disabled}
    onPointerDown={begin} onPointerCancel={() => { start.current = null }}
    onPointerUp={(event) => {
      swiped.current = start.current !== null && event.clientY - start.current > 52
      if (swiped.current) onDismiss()
      start.current = null
    }}
    onClick={() => { if (!swiped.current) onDismiss(); swiped.current = false }}><span /></button>
}
