import { format, parseISO } from 'date-fns'
import { ru } from 'date-fns/locale'
import { CalendarX2, Plus, RotateCw } from 'lucide-react'
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react'
import { easeOut } from '@/shared/lib/motion'
import { useTouchDaySwipe } from '../hooks/use-touch-day-swipe'
import { BookingCard } from './BookingCard'
import { Button } from '@/shared/components/ui/button'
import type { useBookingDays } from '../hooks/use-bookings'
import { dateKey } from '../lib/dates'
import {
  asTime, availableSlots, minutes, slots, workMinutes, workStartMinutes,
} from '../lib/schedule'
import type { Booking, BookingInput } from '../model/booking'

type Interval = Pick<BookingInput, 'date' | 'start' | 'end'>
type DayQuery = ReturnType<typeof useBookingDays>[number]
const position = (time: string) => (minutes(time) - workStartMinutes) / workMinutes * 100

interface GridProps {
  dates: string[]
  date: string
  now: Date
  queries: DayQuery[]
  onSelect: (date: string) => void
  onCreate: (slot: Interval, trigger: HTMLElement) => void
  onEdit: (booking: Booking, trigger: HTMLElement) => void
  direction: number
  createdId?: string
  selectedSlot?: Interval
  mobile: boolean
  onSwipe: (days: number) => void
}

export function ScheduleGrid(props: GridProps) {
  const { dates, queries, direction, mobile, onSwipe } = props
  const swipe = useTouchDaySwipe(dates.length === 1 && mobile, onSwipe)
  const fetching = queries.some((query) => query.isFetching && !query.isPending)
  const failed = queries.some((query) => query.isError)
  const empty = queries.every((query) => query.isSuccess && query.data.length === 0)
  return (
    <>
      {fetching && <p role="status" className="grid-refresh">Обновляем расписание…</p>}
      {failed && <div className="grid-message" role="status">
        <CalendarX2 size={16} /> Не удалось загрузить часть расписания.
        <Button variant="outline" onClick={() => queries.forEach((query) => { if (query.isError) void query.refetch() })}>
          <RotateCw /> Повторить
        </Button>
      </div>}
      <motion.div layoutScroll className="calendar-scroll" data-swipe={dates.length === 1 && mobile}
        tabIndex={0} role="region" aria-label="Календарь бронирований" {...swipe}>
        <div className={dates.length > 1 ? 'calendar calendar-week' : 'calendar'}>
          <div className="calendar-corner" />
          <div className="time-axis" aria-hidden="true">
            {Array.from({ length: 10 }, (_, index) => (
              <span key={index} style={{ top: `${index / 9 * 100}%` }}>{asTime(workStartMinutes + index * 60)}</span>
            ))}
          </div>
          <div className="period-stack">
            <AnimatePresence initial={false} custom={direction}>
              <CalendarPeriod key={dates.join(',')} {...props} />
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
      {empty && <p className="empty-note" role="status">Бронирований пока нет.</p>}
    </>
  )
}

function CalendarPeriod({ dates, date, now, queries, onSelect, onCreate, onEdit, createdId, mobile, selectedSlot }: GridProps) {
  const present = useIsPresent()
  const reduced = useReducedMotion()
  const today = dateKey(now)

  return (
    <motion.div className="calendar-period" data-week={dates.length > 1} data-exiting={!present}
      aria-hidden={!present || undefined} inert={!present || undefined}
      variants={{
        enter: (direction: number) => ({ opacity: 0, x: reduced ? 0 : direction * 16 }),
        visible: { opacity: 1, x: 0 },
        leave: (direction: number) => ({ opacity: 0, x: reduced ? 0 : -direction * 16 }),
      }}
      initial="enter" animate="visible" exit="leave"
      transition={{ duration: reduced ? .06 : .19, ease: easeOut }}>
      {dates.map((day) => (
        <button type="button" className="day-heading" key={day} aria-pressed={day === date}
          aria-current={day === today ? 'date' : undefined}
          aria-label={format(parseISO(day), 'EEEE, d MMMM', { locale: ru })}
          onClick={() => onSelect(day)}>
          <span>{format(parseISO(day), 'EEEEEE', { locale: ru })}</span>
          <strong>{parseISO(day).getDate()}</strong>
        </button>
      ))}
      {dates.map((day, index) => {
        const query = queries[index]
        const canUse = query.isSuccess
        const free = canUse ? availableSlots(day, query.data, now) : []
        const noData = query.isPending || (query.isError && !query.data)
        const currentTime = format(now, 'HH:mm')
        const currentPosition = position(currentTime)
        const unavailable = day < today || noData ? 100
          : day === today ? Math.max(0, Math.min(100, (minutes(currentTime) + 1 - workStartMinutes) / workMinutes * 100)) : 0
        return (
          <div className="day-column" key={day} aria-busy={query.isPending} data-loaded={Boolean(query.data)}
            aria-label={format(parseISO(day), 'd MMMM', { locale: ru })}>
            {unavailable > 0 && <div className="unavailable-block" style={{ height: `${unavailable}%` }} />}
            <div className="time-slots" aria-hidden="true">
              {slots.map((slot) => <div key={slot.start} className="time-slot" />)}
            </div>
            {free.map((slot) => {
              const label = `${slot.start} – ${slot.end}`
              const top = position(slot.start)
              return (
                <button key={slot.start} type="button" className="free-slot"
                  style={{ top: `${top}%`, height: `${position(slot.end) - top}%` }}
                  data-selected={selectedSlot?.date === day && selectedSlot.start === slot.start}
                    aria-label={`Забронировать ${format(parseISO(day), 'd MMMM', { locale: ru })}, ${label}`}
                  onClick={(event) => onCreate({ ...slot, date: day }, event.currentTarget)}>
                  <span className="slot-preview"><Plus aria-hidden="true" /><span><b>Забронировать</b><small>{label}</small></span></span>
                </button>
              )
            })}
            {query.isPending && <div className="day-skeleton" role="status" aria-label="Загружаем бронирования"><i /><i /></div>}
            <AnimatePresence>
              {query.data?.map((booking) => {
                const first = Math.max(0, position(booking.start))
                const last = Math.min(100, position(booking.end))
                if (last <= first) return null
                return <BookingCard key={booking.id} booking={booking} top={first}
                  height={last - first} created={createdId === booking.id} mobile={mobile} onEdit={onEdit} />
              })}
            </AnimatePresence>
            {day === today && currentPosition >= 0 && currentPosition <= 100 && (
              <div className="now-line" style={{ top: `${currentPosition}%` }}><span>{currentTime}</span></div>
            )}
          </div>
        )
      })}
    </motion.div>
  )
}
