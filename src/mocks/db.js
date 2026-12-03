import { bookingInput, bookingRecord } from '../features/bookings/model/booking'
import { conflictMessage, hasConflict } from '../features/bookings/lib/conflicts'
import { schedulingError } from '../features/bookings/lib/schedule'
import { seedBookings } from './seed'

/** @typedef {import('../features/bookings/model/booking').Booking} Booking */
/** @typedef {import('../features/bookings/model/booking').BookingInput} BookingInput */

export const storageKey = 'schedule.bookings.v1'
export class BookingError extends Error {
  /** @param {400 | 404 | 409} status @param {string} message */
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

/** @param {Booking[]} bookings */
function save(bookings) {
  localStorage.setItem(storageKey, JSON.stringify(bookings))
}

/** @returns {Booking[]} */
function read() {
  const raw = localStorage.getItem(storageKey)
  if (raw !== null) {
    /** @type {unknown} */
    let value
    try {
      value = JSON.parse(raw)
    } catch {
      return resetBookings()
    }
    if (Array.isArray(value)) {
      const ids = new Set()
      /** @type {Booking[]} */
      const bookings = []
      for (const item of value) {
        const result = bookingRecord.safeParse(item)
        if (!result.success || ids.has(result.data.id)) continue
        ids.add(result.data.id)
        bookings.push(result.data)
      }
      if (bookings.length !== value.length) save(bookings)
      return bookings
    }
  }
  return resetBookings()
}

/** @param {unknown} data @returns {BookingInput} */
function validate(data) {
  const result = bookingInput.safeParse(data)
  if (!result.success) throw new BookingError(400, result.error.issues[0].message)
  return result.data
}

/** @param {BookingInput} input @param {Booking} [current] */
function validateSchedule(input, current) {
  const error = schedulingError(input, new Date(), current)
  if (error) throw new BookingError(400, error.message)
}

/** @param {Booking[]} bookings @param {string} id */
function find(bookings, id) {
  const booking = bookings.find((item) => item.id === id)
  if (!booking) throw new BookingError(404, 'Бронирование не найдено.')
  return booking
}

/** @param {string} date @returns {Booking[]} */
export function getBookings(date) {
  return read().filter((booking) => booking.date === date)
    .sort((left, right) => left.start.localeCompare(right.start))
}

/** @param {unknown} data @returns {Booking} */
export function createBooking(data) {
  const bookings = read()
  const input = validate(data)
  validateSchedule(input)
  if (hasConflict(bookings, input)) throw new BookingError(409, conflictMessage)
  const booking = { ...input, id: crypto.randomUUID() }
  save([...bookings, booking])
  return booking
}

/** @param {string} id @param {Partial<BookingInput>} data @returns {Booking} */
export function updateBooking(id, data) {
  const bookings = read()
  const current = find(bookings, id)
  const input = validate({ ...current, ...data })
  validateSchedule(input, current)
  if (hasConflict(bookings, input, id)) throw new BookingError(409, conflictMessage)
  const booking = { ...input, id }
  save(bookings.map((item) => item.id === id ? booking : item))
  return booking
}

/** @param {string} id */
export function deleteBooking(id) {
  const bookings = read()
  find(bookings, id)
  save(bookings.filter((booking) => booking.id !== id))
}

/** @returns {Booking[]} */
export function resetBookings() {
  const bookings = seedBookings()
  save(bookings)
  return bookings
}
