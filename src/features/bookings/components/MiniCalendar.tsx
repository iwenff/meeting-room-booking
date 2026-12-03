import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { addDays, addMonths, format, isSameMonth, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import { ru } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, DoorOpen } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { easeOut } from '@/shared/lib/motion'
import { Button } from '@/shared/components/ui/button'
import { dateKey } from '../lib/dates'
import { roomName, weekDates, workHours } from '../lib/schedule'

export function MiniCalendar({ date, today, onSelect }: {
  date: string; today: string; onSelect: (date: string) => void
}) {
  const indicatorId = useId()
  const selectedMonth = date.slice(0, 7)
  const [view, setView] = useState({ anchor: selectedMonth, month: startOfMonth(parseISO(date)), direction: 0 })
  const month = view.anchor === selectedMonth ? view.month : startOfMonth(parseISO(date))
  const reduced = useReducedMotion()
  const dates = useRef<HTMLDivElement>(null)
  const first = startOfWeek(month, { weekStartsOn: 1 })
  const selectedWeek = weekDates(date)
  const monthKey = dateKey(month)
  const weeks = Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, index) => addDays(first, week * 7 + index)),
  )

  function slide(direction: number) {
    setView({ anchor: selectedMonth, month: addMonths(month, direction), direction })
  }

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, day: Date) {
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    const offset = offsets[event.key]
    if (offset === undefined) return
    event.preventDefault()
    const next = addDays(day, offset)
    const key = dateKey(next)
    const target = () => dates.current?.querySelector<HTMLButtonElement>(`[data-date="${key}"]`)
    const button = target()
    if (button) button.focus()
    else {
      setView({ anchor: selectedMonth, month: startOfMonth(next), direction: Math.sign(offset) })
      requestAnimationFrame(() => target()?.focus())
    }
  }

  return (
    <div className="mini-calendar">
      <div className="month-nav">
        <Button size="icon" variant="ghost" aria-label="Предыдущий месяц" onClick={() => slide(-1)}><ChevronLeft /></Button>
        <span aria-live="polite">{format(month, 'LLLL yyyy', { locale: ru })}</span>
        <Button size="icon" variant="ghost" aria-label="Следующий месяц" onClick={() => slide(1)}><ChevronRight /></Button>
      </div>
      <div className="mini-week mini-week-labels" aria-hidden="true">
        {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((day) => <span key={day}>{day}</span>)}
      </div>
      <div ref={dates}>
        <motion.div key={monthKey} initial={{ opacity: .35, x: reduced ? 0 : view.direction * 10 }}
          animate={{ opacity: 1, x: 0 }} transition={{ duration: .17, ease: easeOut }}>
          {weeks.map((week) => (
            <div className="mini-week" data-selected={selectedWeek.includes(dateKey(week[0]))} key={dateKey(week[0])}>
              {week.map((day) => {
                const key = dateKey(day)
                return <button type="button" className="mini-date" key={key}
                  aria-pressed={key === date} aria-current={key === today ? 'date' : undefined}
                  data-date={key} data-outside={!isSameMonth(day, month)} aria-label={format(day, 'd MMMM yyyy', { locale: ru })}
                  onKeyDown={(event) => moveFocus(event, day)} onClick={() => {
                    if (!isSameMonth(day, month)) setView({ anchor: key.slice(0, 7), month: startOfMonth(day), direction: day > month ? 1 : -1 })
                    onSelect(key)
                  }}>
                    {key === date && <motion.i aria-hidden="true" layoutId={reduced ? undefined : indicatorId}
                      transition={{ duration: .19, ease: easeOut }} />}
                    <span>{day.getDate()}</span>
                  </button>
              })}
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  )
}

export function RoomSidebar(props: Parameters<typeof MiniCalendar>[0]) {
  return (
    <aside className="room-sidebar" aria-label="Переговорная и выбор даты">
      <div className="room-card">
        <span className="room-icon"><DoorOpen aria-hidden="true" size={20} /></span>
        <div><strong>{roomName}</strong><p>{workHours}</p></div>
      </div>
      <section className="date-section">
        <h2>Выберите дату</h2>
        <MiniCalendar {...props} />
      </section>
      <section className="legend">
        <h2>Обозначения</h2>
        <ul>
          <li><i />Свободно</li>
          <li><i className="legend-booked" />Забронировано</li>
          <li><i className="legend-unavailable" />Недоступно</li>
        </ul>
      </section>
    </aside>
  )
}
