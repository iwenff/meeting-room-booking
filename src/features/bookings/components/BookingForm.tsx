import { useEffect, useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { easeOut } from '@/shared/lib/motion'
import { ApiError } from '@/shared/api/request'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useBookingChange, useBookings } from '../hooks/use-bookings'
import { conflictMessage, hasConflict } from '../lib/conflicts'
import { durationLabel, minutes, schedulingError, workEnd, workStart } from '../lib/schedule'
import { bookingDate, bookingInput, type Booking, type BookingInput } from '../model/booking'
import { DeleteBooking } from './DeleteBooking'

interface Props {
  initial: BookingInput
  booking?: Booking
  now: Date
  onClose: () => void
  onDirty: (dirty: boolean) => void
  onPending: (pending: boolean) => void
  onCreated: (id: string) => void
  onSaved: (date: string, message: string) => void
}

export function BookingForm({ initial, booking, now, onClose, onDirty, onPending, onCreated, onSaved }: Props) {
  const prefix = useId()
  const [message, setMessage] = useState('')
  const mutation = useBookingChange(onCreated)
  const reduced = useReducedMotion()
  const { register, handleSubmit, watch, setError, setFocus, formState: { errors, isSubmitting, isDirty } } = useForm<BookingInput>({
    resolver: zodResolver(bookingInput),
    reValidateMode: 'onChange',
    defaultValues: initial,
  })

  useEffect(() => onDirty(isDirty), [isDirty, onDirty])
  useEffect(() => { setFocus('title') }, [setFocus])

  const [date, start, end] = watch(['date', 'start', 'end'])
  const day = useBookings(date, bookingDate.safeParse(date).success)
  const interval = bookingInput.safeParse({ date, start, end, title: 'Встреча' })
  const duration = minutes(end) - minutes(start)
  const restriction = interval.success ? schedulingError(interval.data, now, booking) : undefined
  const conflict = interval.success && day.data && hasConflict(day.data, interval.data, booking?.id)
  const availability = restriction ? restriction.message : conflict ? conflictMessage
    : !interval.success ? 'Укажите дату, начало и окончание встречи.'
    : day.isError ? 'Не удалось проверить доступность. При сохранении время будет проверено снова.'
    : day.isPending ? 'Проверяем доступность…' : 'Интервал свободен.'

  async function submit(data: BookingInput) {
    setMessage('')
    const issue = schedulingError(data, new Date(), booking)
    if (issue) {
      setError(issue.field, { message: issue.message }, { shouldFocus: true })
      return
    }
    if (hasConflict(day.data ?? [], data, booking?.id)) {
      setMessage(conflictMessage)
      return
    }
    onPending(true)
    try {
      await mutation.mutateAsync(booking
        ? { type: 'update', id: booking.id, previousDate: booking.date, data }
        : { type: 'create', data })
      onSaved(data.date, booking ? 'Изменения сохранены.' : 'Бронирование добавлено.')
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : 'Не удалось сохранить бронирование. Попробуйте ещё раз.')
    } finally {
      onPending(false)
    }
  }

  return (
    <form noValidate onChange={() => setMessage('')} onSubmit={handleSubmit(submit)}>
      <fieldset disabled={isSubmitting} className="form-fields">
        {([
          ['title', 'Название', 'text'],
          ['date', 'Дата', 'date'],
          ['start', 'Начало', 'time'],
          ['end', 'Окончание', 'time'],
        ] as const).map(([field, label, type]) => {
          const id = `${prefix}-${field}`
          return (
            <div key={field} className={`form-${field}`}>
              <label htmlFor={id}>{label}</label>
              <Input id={id} type={type} required aria-invalid={Boolean(errors[field])}
                aria-describedby={errors[field] ? `${id}-error` : undefined}
                min={type === 'time' ? workStart : undefined} max={type === 'time' ? workEnd : undefined}
                placeholder={field === 'title' ? 'Например, встреча с командой' : undefined}
                {...register(field)} />
              <AnimatePresence initial={false}>
                {errors[field] && <motion.p className="field-error animated-error" id={`${id}-error`}
                  initial={{ opacity: 0, height: reduced ? 'auto' : 0 }} animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: reduced ? 'auto' : 0 }}
                  transition={{ duration: reduced ? .06 : .18, ease: easeOut }}>{errors[field]?.message}</motion.p>}
              </AnimatePresence>
            </div>
          )
        })}
      </fieldset>
      <div className="availability" data-warning={Boolean(restriction || conflict || message)} role="status">
        {duration > 0 && <motion.strong key={duration} initial={{ opacity: .5 }} animate={{ opacity: 1 }}
          transition={{ duration: .15 }}>Продолжительность · {durationLabel(duration)}</motion.strong>}
        {!message && <span>{availability}</span>}
        {message && <motion.span role="alert" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ duration: .19 }}>{message}</motion.span>}
      </div>
      <div className="dialog-actions">
        {booking && <DeleteBooking booking={booking} disabled={isSubmitting}
          onDeleted={() => onSaved(booking.date, 'Бронирование удалено.')} />}
        <Button variant="outline" type="button" onClick={onClose} disabled={isSubmitting}>Отмена</Button>
        <Button type="submit" className="save-button" disabled={isSubmitting}>
          {isSubmitting && <LoaderCircle aria-hidden="true" className="submit-spinner" />}
          {isSubmitting ? 'Сохраняем…' : 'Сохранить'}
        </Button>
      </div>
    </form>
  )
}
