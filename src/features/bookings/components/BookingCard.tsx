import { useId, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { ru } from 'date-fns/locale'
import { CalendarDays, CheckCircle2, Clock3, Timer } from 'lucide-react'
import { HoverCard } from 'radix-ui'
import { motion, useIsPresent, useReducedMotion } from 'motion/react'
import { easeOut } from '@/shared/lib/motion'
import { durationLabel, minutes } from '../lib/schedule'
import type { Booking } from '../model/booking'

export function BookingDetails({ booking }: { booking: Booking }) {
  const duration = minutes(booking.end) - minutes(booking.start)
  return (
    <dl className="booking-details">
      <div><dt><CalendarDays /> <span className="sr-only">Дата</span></dt><dd>{format(parseISO(booking.date), 'd MMMM yyyy', { locale: ru })}</dd></div>
      <div><dt><Clock3 /> <span className="sr-only">Время</span></dt><dd>{booking.start} – {booking.end}</dd></div>
      <div><dt><Timer /> <span className="sr-only">Продолжительность</span></dt><dd>{durationLabel(duration)}</dd></div>
      <div><dt><CheckCircle2 /> <span className="sr-only">Статус</span></dt><dd>Забронировано</dd></div>
    </dl>
  )
}

export function BookingCard({ booking, top, height, created, mobile, onEdit }: {
  booking: Booking
  top: number
  height: number
  created: boolean
  mobile: boolean
  onEdit: (booking: Booking, trigger: HTMLElement) => void
}) {
  const reduced = useReducedMotion()
  const present = useIsPresent()
  const descriptionId = useId()
  const [focused, setFocused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const duration = minutes(booking.end) - minutes(booking.start)
  const rest = { opacity: 1, scale: 1, y: 0 }
  const trigger = (
    <button type="button" className="booking-card" data-compact={duration <= 30} data-created={created}
      aria-label={`${mobile ? 'Подробнее' : 'Редактировать'}: ${booking.title}, ${booking.start} – ${booking.end}`}
      aria-describedby={mobile ? undefined : descriptionId}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) { setDismissed(false); setFocused(true) }
      }}
      onBlur={() => setFocused(false)}
      onPointerEnter={() => setDismissed(false)}
      onKeyDown={(event) => { if (event.key === 'Escape') setDismissed(true) }}
      onClick={(event) => { setDismissed(true); setHovered(false); onEdit(booking, event.currentTarget) }}>
      <strong>{booking.title}</strong>
      <span>{booking.start} – {booking.end}</span>
      {duration >= 75 && <small>{durationLabel(duration)}</small>}
    </button>
  )
  return (
    <motion.div className="booking-position" style={{ top: `${top}%`, height: `${height}%` }}
      data-exiting={!present} aria-hidden={!present || undefined} inert={!present || undefined}
      layout={reduced ? false : true}
      initial={created ? { opacity: 0, scale: reduced ? 1 : .96, y: reduced ? 0 : 4 } : false}
      animate={rest} exit={{ opacity: 0, scale: reduced ? 1 : .96 }}
      transition={{
        duration: reduced ? .06 : .23, ease: easeOut,
        layout: { duration: .24, ease: easeOut },
        opacity: { duration: reduced ? .06 : present ? .23 : .19 },
      }}>
      {mobile ? trigger : <HoverCard.Root open={present && !dismissed && (focused || hovered)}
        openDelay={300} closeDelay={125} onOpenChange={setHovered}>
        <HoverCard.Trigger asChild>
          {trigger}
        </HoverCard.Trigger>
        <span id={descriptionId} className="sr-only">
          {format(parseISO(booking.date), 'd MMMM yyyy', { locale: ru })}. {durationLabel(duration)}. Забронировано.
        </span>
        <HoverCard.Portal>
          <HoverCard.Content className="booking-hover-card" side="right" align="start"
            sideOffset={8} collisionPadding={12} role="tooltip">
            <strong>{booking.title}</strong>
            <BookingDetails booking={booking} />
            <p>Нажмите для редактирования.</p>
          </HoverCard.Content>
        </HoverCard.Portal>
      </HoverCard.Root>}
    </motion.div>
  )
}
