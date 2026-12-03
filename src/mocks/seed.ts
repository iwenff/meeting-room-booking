import { addDays, startOfWeek } from 'date-fns'
import { dateKey } from '../features/bookings/lib/dates'
import type { Booking } from '../features/bookings/model/booking'

export function seedBookings(today = new Date()): Booking[] {
  const date = dateKey(today)
  const monday = startOfWeek(today, { weekStartsOn: 1 })
  const week = [
    { start: '10:00', end: '11:30', title: 'Созвон' },
    { start: '12:00', end: '14:00', title: 'Встреча' },
    { start: '09:30', end: '11:00', title: 'Дизайн' },
    { start: '13:00', end: '14:30', title: 'Проект' },
    { start: '11:00', end: '12:30', title: 'Команда' },
    { start: '14:00', end: '15:30', title: 'Презентация' },
  ]
  return [
    { id: 'demo-1', date, start: '09:30', end: '10:15', title: 'Планирование недели' },
    { id: 'demo-2', date, start: '11:00', end: '12:00', title: 'Встреча с командой' },
    { id: 'demo-3', date, start: '14:30', end: '15:15', title: 'Обсуждение проекта' },
    ...week.flatMap((booking, index) => {
      const day = dateKey(addDays(monday, index))
      return day === date ? [] : [{ ...booking, id: `demo-week-${index}`, date: day }]
    }),
  ]
}
