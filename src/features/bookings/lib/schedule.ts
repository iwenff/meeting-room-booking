import { addDays, format, parseISO, startOfWeek } from 'date-fns'
import type { Booking, BookingInput } from '../model/booking'
import { dateKey } from './dates'
import { minBookingMinutes, minutes } from './time'
export { minutes } from './time'

export const workStart = '09:00'
export const workEnd = '18:00'
export const workHours = `${workStart} - ${workEnd}`
export const roomName = 'Переговорная № 1'
const slotMinutes = minBookingMinutes

export function asTime(value: number) {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`
}

export const workStartMinutes = minutes(workStart)
export const workMinutes = minutes(workEnd) - workStartMinutes
export const slots = Array.from({ length: workMinutes / slotMinutes }, (_, index) => {
  const start = workStartMinutes + index * slotMinutes
  return { start: asTime(start), end: asTime(start + slotMinutes) }
})

export function weekDates(date: string) {
  const monday = startOfWeek(parseISO(date), { weekStartsOn: 1 })
  return Array.from({ length: 7 }, (_, index) => dateKey(addDays(monday, index)))
}

export function hasStarted(date: string, start: string, now: Date) {
  const today = dateKey(now)
  return date < today || (date === today && start <= format(now, 'HH:mm'))
}

export function schedulingError(data: BookingInput, now: Date, current?: Booking) {
  if (current && current.date === data.date && current.start === data.start && current.end === data.end) return
  if (data.start < workStart) return { field: 'start', message: 'Рабочий день начинается в 09:00.' } as const
  if (data.end > workEnd) return { field: 'end', message: 'Рабочий день заканчивается в 18:00.' } as const
  if (hasStarted(data.date, data.start, now)) return { field: 'start', message: 'Это время уже прошло.' } as const
}

export function availableSlots(date: string, bookings: Booking[], now: Date) {
  const today = dateKey(now)
  if (date < today) return []
  const earliest = date === today ? minutes(format(now, 'HH:mm')) + 1 : workStartMinutes
  const windows: { start: number; end: number }[] = []
  let cursor = Math.max(workStartMinutes, earliest)
  const dayEnd = minutes(workEnd)
  const ordered = bookings.filter((booking) => booking.date === date)
    .sort((a, b) => a.start.localeCompare(b.start))
  for (const booking of ordered) {
    const start = Math.min(minutes(booking.start), dayEnd)
    if (start > cursor) windows.push({ start: cursor, end: start })
    cursor = Math.max(cursor, minutes(booking.end))
    if (cursor >= dayEnd) break
  }
  if (cursor < dayEnd) windows.push({ start: cursor, end: dayEnd })

  return windows.flatMap(({ start, end }) =>
    Array.from({ length: Math.floor((end - start) / slotMinutes) }, (_, index) => {
      const slotStart = start + index * slotMinutes
      return { start: asTime(slotStart), end: asTime(slotStart + slotMinutes) }
    }),
  )
}

export function durationLabel(duration: number) {
  const hours = Math.floor(duration / 60)
  const remainder = duration % 60
  return [hours && `${hours} ч`, remainder && `${remainder} мин`].filter(Boolean).join(' ')
}
