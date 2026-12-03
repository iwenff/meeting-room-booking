import type { Booking, BookingInput } from '../model/booking'

export const conflictMessage = 'Это время уже занято. Выберите другой интервал.'

export function hasConflict(bookings: Booking[], candidate: BookingInput, excludedId?: string) {
  return bookings.some(({ id, date, start, end }) =>
    id !== excludedId && date === candidate.date && start < candidate.end && candidate.start < end,
  )
}
