import { z } from 'zod'
import { maxBookingMinutes, minBookingMinutes, minutes } from '../lib/time'

export const bookingDate = z.iso.date({ error: 'Укажите дату в формате ГГГГ-ММ-ДД.' })
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Укажите время в формате ЧЧ:ММ.')

const bookingFields = z.object({
  date: bookingDate,
  start: time,
  end: time,
  title: z.string().trim().min(1, 'Введите название.').max(120, 'Максимум 120 символов.'),
})

const validInterval = ({ start, end }: { start: string; end: string }) => start < end
const intervalError = { path: ['end'], message: 'Окончание должно быть позже начала.' }

const validDuration = ({ start, end }: { start: string; end: string }) =>
  minutes(end) - minutes(start) <= maxBookingMinutes
const durationError = { path: ['end'], message: 'Бронирование может длиться не более 2 часов.' }

export const bookingInput = bookingFields.refine(validInterval, intervalError)
  .refine(({ start, end }) => start >= end || minutes(end) - minutes(start) >= minBookingMinutes,
    { path: ['end'], message: 'Бронирование должно длиться не менее 30 минут.' })
  .refine(validDuration, durationError)

// Keep previously stored short appointments visible and occupying their original time.

export const bookingRecord = bookingFields.extend({ id: z.string().min(1) })
  .refine(validInterval, intervalError).refine(validDuration, durationError)
export const bookingPatch = bookingFields.partial().strict().refine(
  (data) => Object.keys(data).length > 0,
  'Укажите хотя бы одно поле.',
)

export type BookingInput = z.infer<typeof bookingInput>
export type Booking = z.infer<typeof bookingRecord>
