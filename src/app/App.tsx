import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Tooltip } from 'radix-ui'
import { CalendarDays, CheckCircle2, Clock3, Plus, X } from 'lucide-react'
import { BookingSheet } from '@/features/bookings/components/BookingSheet'
import { CalendarToolbar, type Mode } from '@/features/bookings/components/CalendarToolbar'
import { RoomSidebar } from '@/features/bookings/components/MiniCalendar'
import { ScheduleGrid } from '@/features/bookings/components/ScheduleGrid'
import { useBookingDays } from '@/features/bookings/hooks/use-bookings'
import { dateKey, shiftDate } from '@/features/bookings/lib/dates'
import { availableSlots, roomName, weekDates, workHours } from '@/features/bookings/lib/schedule'
import type { Booking, BookingInput } from '@/features/bookings/model/booking'
import { easeOut } from '@/shared/lib/motion'
import { useTouchLayout } from '@/shared/hooks/use-media'
import { Button } from '@/shared/components/ui/button'

type Editor = { initial: BookingInput; booking?: Booking }

export function App() {
  const [now, setNow] = useState(() => new Date())
  const today = dateKey(now)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const date = selectedDate ?? today
  const mobile = useTouchLayout()
  const reduced = useReducedMotion()
  const [mode, setMode] = useState<Mode>(() => mobile ? 'day' : 'week')
  const [direction, setDirection] = useState(0)
  const [createdId, setCreatedId] = useState<string>()
  const [editor, setEditor] = useState<Editor | null>(null)
  const [notice, setNotice] = useState('')
  const editTrigger = useRef<HTMLElement | null>(null)
  const todayButton = useRef<HTMLButtonElement>(null)
  const dates = mode === 'week' ? weekDates(date) : [date]
  const queries = useBookingDays(dates)
  const selected = queries[dates.indexOf(date)]
  const firstSlot = selected.isSuccess ? availableSlots(date, selected.data, now)[0] : undefined
  const disabledReason = date < today ? 'Выбранная дата уже прошла.'
    : selected.isError ? 'Расписание недоступно.'
    : selected.isPending ? 'Загружаем расписание…' : 'На выбранный день нет свободных интервалов.'

  useEffect(() => {
    const refresh = () => setNow(new Date())
    const timer = window.setInterval(refresh, 15_000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4500)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (!createdId) return
    const timeout = window.setTimeout(() => setCreatedId(undefined), 1800)
    return () => window.clearTimeout(timeout)
  }, [createdId])

  function navigate(next: string) {
    setDirection(next === date ? 0 : next > date ? 1 : -1)
    setSelectedDate(next)
  }

  function changeMode(next: Mode) {
    setDirection(0)
    setMode(next)
  }

  function openEditor(initial: BookingInput, trigger: HTMLElement, booking?: Booking) {
    editTrigger.current = trigger
    setNotice('')
    setEditor({ initial, booking })
  }

  function createForDate(trigger: HTMLElement) {
    if (firstSlot) openEditor({ ...firstSlot, date, title: '' }, trigger)
  }

  function restoreFocus() {
    const trigger = editTrigger.current
    if (trigger?.isConnected && !trigger.matches(':disabled') && !trigger.closest('[inert]')) trigger.focus()
    else todayButton.current?.focus()
    editTrigger.current = null
  }

  return (
    <div className="workspace">
      <header className="topbar">
        <div className="brand"><span><CalendarDays size={18} aria-hidden="true" /></span>Meeting Room</div>
        <div className="topbar-meta"><span className="topbar-room">{roomName}</span><span><Clock3 size={16} />{workHours}</span></div>
      </header>
      <div className="workspace-body">
        <RoomSidebar date={date} today={today} onSelect={navigate} />
        <main className="schedule-main">
          <div className="schedule-intro">
            <div><h1>Расписание переговорной</h1><p>Выберите удобное время для встречи</p></div>
            <div className="intro-action">
              <Button onClick={(event) => createForDate(event.currentTarget)} disabled={!firstSlot}
                aria-describedby={!firstSlot ? 'unavailable-reason' : undefined}>
                <Plus /> Забронировать
              </Button>
            </div>
          </div>
          <CalendarToolbar date={date} dates={dates} today={today} todayButton={todayButton}
            mode={mode} onSelect={navigate} onStep={(step) => navigate(shiftDate(date, step * (mode === 'week' ? 7 : 1)))}
            onToday={() => { navigate(today); setSelectedDate(null) }} onMode={changeMode} />
          <ScheduleGrid dates={dates} date={date} now={now} queries={queries} onSelect={navigate}
            onCreate={(slot, trigger) => openEditor({ ...slot, title: '' }, trigger)}
            onEdit={(booking, trigger) => openEditor(booking, trigger, booking)}
            createdId={createdId} mobile={mobile} direction={direction}
            selectedSlot={editor && !editor.booking ? editor.initial : undefined}
            onSwipe={(days) => navigate(shiftDate(date, days))} />
          <div className="schedule-bottom">
            {!firstSlot && <p id="unavailable-reason">{disabledReason}</p>}
            <Tooltip.Provider delayDuration={270}>
              <Tooltip.Root>
                <Tooltip.Trigger asChild>
                  <Button className="floating-create" size="icon" aria-label="Создать бронирование" disabled={!firstSlot}
                    aria-describedby={!firstSlot ? 'unavailable-reason' : undefined}
                    onClick={(event) => createForDate(event.currentTarget)}><Plus /></Button>
                </Tooltip.Trigger>
                {!mobile && <Tooltip.Portal><Tooltip.Content className="create-tooltip" side="left" sideOffset={10}>
                  Новое бронирование
                </Tooltip.Content></Tooltip.Portal>}
              </Tooltip.Root>
            </Tooltip.Provider>
          </div>
        </main>
      </div>
      <div className="toast-region" role="status">
        <AnimatePresence initial={false}>
          {notice && <motion.div key={notice} className="toast"
            initial={{ opacity: 0, y: reduced ? 0 : -10 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: .15 } }} transition={{ duration: .2, ease: easeOut }}>
            <CheckCircle2 size={18} />{notice}
            <Button size="icon" variant="ghost" aria-label="Закрыть уведомление" onClick={() => setNotice('')}><X /></Button>
          </motion.div>}
        </AnimatePresence>
      </div>
      {editor && <BookingSheet {...editor} now={now} mobile={mobile} onClose={() => setEditor(null)}
        onCreated={setCreatedId} onRestoreFocus={restoreFocus}
        onSaved={(savedDate, message) => { navigate(savedDate); setEditor(null); setNotice(message) }} />}
    </div>
  )
}
