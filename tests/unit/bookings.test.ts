import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dateKey } from '../../src/features/bookings/lib/dates'
import { availableSlots } from '../../src/features/bookings/lib/schedule'
import { hasConflict } from '../../src/features/bookings/lib/conflicts'
import { bookingInput } from '../../src/features/bookings/model/booking'
import { seedBookings } from '../../src/mocks/seed'
import { createBooking, getBookings, storageKey, updateBooking } from '../../src/mocks/db'

const date = '2026-12-03'
const input = { date, start: '09:00', end: '09:30', title: 'Проверка' }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 3, 8, 30))
  localStorage.clear()
})
afterEach(() => vi.useRealTimers())

describe('правила бронирования', () => {
  it('проверяет календарную дату, название и направление интервала', () => {
    expect(bookingInput.safeParse({ ...input, date: '2026-02-30' }).success).toBe(false)
    expect(bookingInput.safeParse({ ...input, title: '   ' }).success).toBe(false)
    expect(bookingInput.safeParse({ ...input, end: input.start }).success).toBe(false)
  })

  it('разрешает смежные интервалы и редактирование собственного интервала', () => {
    expect(hasConflict(getBookings(date), input)).toBe(false)
    const created = createBooking(input)
    expect(hasConflict(getBookings(date), input)).toBe(true)
    expect(updateBooking(created.id, { title: 'Обновлено' }).title).toBe('Обновлено')
    expect(() => updateBooking(created.id, { end: '09:31' })).toThrow(/уже занято/)
    expect(getBookings(date)[0].end).toBe('09:30')
  })

  it('отклоняет новые записи в прошлом и за рамками рабочего дня', () => {
    expect(() => createBooking({ ...input, date: dateKey(new Date(2026, 11, 2)) })).toThrow(/прошло/)
    expect(() => createBooking({ ...input, start: '08:59' })).toThrow(/09:00/)
    expect(() => createBooking({ ...input, start: '17:30', end: '18:01' })).toThrow(/18:00/)
  })

  it('предлагает только полные 30 минут между текущим временем и встречами', () => {
    const now = new Date(2026, 11, 3, 10, 5)
    expect(availableSlots(date, getBookings(date), now)[0]).toEqual({ start: '10:15', end: '10:45' })
    expect(availableSlots(date, [], now)[0]).toEqual({ start: '10:06', end: '10:36' })
  })

  it('принимает 30 и 120 минут, окончание ровно в 18:00 и один интервал на разных датах', () => {
    expect(() => createBooking({ ...input, end: '09:29' })).toThrow(/30 минут/)
    expect(createBooking({ ...input, start: '17:30', end: '18:00' }).end).toBe('18:00')
    expect(createBooking({ ...input, start: '16:00', end: '18:00', date: '2026-12-10' }).end).toBe('18:00')
    expect(createBooking({ ...input, start: '17:30', end: '18:00', date: '2026-12-11' }).end).toBe('18:00')
    expect(availableSlots(date, [{ ...input, id: 'late', start: '17:29', end: '18:00' }],
      new Date(2026, 11, 3, 17, 0))).toEqual([])
  })

  it('сохраняет старую короткую запись и проверяет все демонстрационные записи', () => {
    const legacy = { ...input, id: 'legacy', start: '17:40', end: '18:00' }
    localStorage.setItem(storageKey, JSON.stringify([legacy]))
    expect(getBookings(date)).toEqual([legacy])
    expect(availableSlots(date, [legacy], new Date(2026, 11, 3, 17, 0))).toEqual([{ start: '17:01', end: '17:31' }])
    const seed = seedBookings()
    expect(new Set(seed.map((booking) => booking.id)).size).toBe(seed.length)
    for (const booking of seed) {
      expect(bookingInput.safeParse(booking).success).toBe(true)
      expect(booking.start >= '09:00' && booking.end <= '18:00').toBe(true)
      expect(hasConflict(seed, booking, booking.id)).toBe(false)
    }
  })

  it('удаляет только невалидные старые записи и оставляет корректные', () => {
    const valid = { ...input, id: 'keep' }
    const invalid = { ...input, id: 'old', start: '11:00', end: '14:00' }
    localStorage.setItem(storageKey, JSON.stringify([invalid, valid, { id: 0 }]))
    expect(getBookings(date)).toEqual([valid])
    expect(JSON.parse(localStorage.getItem(storageKey) ?? 'null')).toEqual([valid])
    expect(bookingInput.safeParse({ ...input, end: '11:00' }).success).toBe(true)
    expect(bookingInput.safeParse({ ...input, end: '11:01' }).success).toBe(false)
  })

  it('восстанавливает повреждённое хранилище и сохраняет пустую базу', () => {
    for (const raw of ['{', 'null']) {
      localStorage.setItem(storageKey, raw)
      expect(getBookings(date).length).toBeGreaterThan(0)
    }
    localStorage.setItem(storageKey, '[]')
    expect(getBookings(date)).toEqual([])
    expect(localStorage.getItem(storageKey)).toBe('[]')
  })
})
