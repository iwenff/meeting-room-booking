import { addDays, formatISO, parseISO } from 'date-fns'

export function dateKey(date = new Date()) {
  return formatISO(date, { representation: 'date' })
}

export function shiftDate(date: string, days: number) {
  return dateKey(addDays(parseISO(date), days))
}
