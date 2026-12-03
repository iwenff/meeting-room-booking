import { useEffect, useRef, useState } from 'react'
import { Dialog } from 'radix-ui'
import { ArrowLeft, Pencil, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Button } from '@/shared/components/ui/button'
import { SheetHandle } from '@/shared/components/ui/sheet-handle'
import { useVisualViewport } from '@/shared/hooks/use-visual-viewport'
import { easeOut } from '@/shared/lib/motion'
import { BookingDetails } from './BookingCard'
import { BookingForm } from './BookingForm'
import { DeleteBooking } from './DeleteBooking'
import type { Booking, BookingInput } from '../model/booking'

interface Props {
  initial: BookingInput
  booking?: Booking
  now: Date
  mobile: boolean
  onClose: () => void
  onRestoreFocus: () => void
  onCreated: (id: string) => void
  onSaved: (date: string, message: string) => void
}

export function BookingSheet({ initial, booking, now, mobile, onClose, onRestoreFocus, onCreated, onSaved }: Props) {
  const [open, setOpen] = useState(true)
  const [editing, setEditing] = useState(!mobile || !booking)
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [saved, setSaved] = useState<{ date: string; message: string }>()
  const reduced = useReducedMotion()
  const panel = useRef<HTMLDivElement>(null)
  const resumeButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (confirm) resumeButton.current?.focus()
  }, [confirm])
  useVisualViewport(panel, mobile && open)

  function dismiss() {
    if (pending) return
    if (dirty) { setConfirm(true); return }
    setOpen(false)
  }

  function complete(date: string, message: string) {
    setSaved({ date, message })
    setOpen(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) dismiss() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content ref={panel} className="booking-dialog" data-sheet={mobile}
          onOpenAutoFocus={(event) => {
            const field = panel.current?.querySelector('input')
            if (field) { event.preventDefault(); field.focus() }
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (saved) onSaved(saved.date, saved.message)
            else onClose()
            requestAnimationFrame(onRestoreFocus)
          }}
          onEscapeKeyDown={(event) => {
            if (pending || confirm) { event.preventDefault(); if (!pending) setConfirm(false) }
          }}>
          {mobile && <SheetHandle onDismiss={dismiss} disabled={pending} />}
          <div className="dialog-heading">
            <Dialog.Title>{editing ? booking ? 'Редактирование бронирования' : 'Новое бронирование' : booking?.title}</Dialog.Title>
            <Button variant="ghost" size="icon" aria-label="Закрыть форму" onClick={dismiss} disabled={pending}><X /></Button>
          </div>
          <Dialog.Description className="dialog-description">Переговорная № 1 · 09:00 - 18:00</Dialog.Description>
          <AnimatePresence initial={false} mode="wait">
            {editing ? <motion.div key="edit" initial={{ opacity: 0, x: reduced ? 0 : 8 }} animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }} transition={{ duration: .15, ease: easeOut }}>
              <BookingForm initial={initial} booking={booking} now={now} onClose={dismiss} onSaved={complete}
                onCreated={onCreated} onDirty={setDirty} onPending={setPending} />
            </motion.div> : booking && <motion.div key="details" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              exit={{ opacity: 0 }} transition={{ duration: .12 }}>
              <BookingDetails booking={booking} />
              <div className="dialog-actions sheet-detail-actions">
                <DeleteBooking booking={booking} onDeleted={() => complete(booking.date, 'Бронирование удалено.')} />
                <Button onClick={() => setEditing(true)}><Pencil /> Редактировать</Button>
              </div>
            </motion.div>}
          </AnimatePresence>
          {confirm && <div className="discard-panel" role="group" aria-label="Несохранённые изменения">
            <p role="status">Закрыть форму без сохранения?</p>
            <div className="dialog-actions">
              <Button ref={resumeButton} variant="outline" onClick={() => { setConfirm(false); panel.current?.querySelector('input')?.focus() }}><ArrowLeft /> Продолжить</Button>
              <Button variant="destructive" onClick={() => setOpen(false)}>Закрыть</Button>
            </div>
          </div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
