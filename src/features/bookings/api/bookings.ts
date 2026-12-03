import { z } from 'zod'
import { request } from '@/shared/api/request'
import { bookingRecord, type BookingInput } from '../model/booking'

const path = '/api/bookings'
const bookingPath = (id: string) => `${path}/${encodeURIComponent(id)}`
const bookingList = z.array(bookingRecord)
const emptyResponse = z.undefined()

function json(method: string, data: Partial<BookingInput>): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }
}

export const bookingsApi = {
  list: (date: string, signal?: AbortSignal) =>
    request(`${path}?${new URLSearchParams({ date })}`, bookingList, { signal }),
  create: (data: BookingInput) => request(path, bookingRecord, json('POST', data)),
  update: (id: string, data: Partial<BookingInput>) => request(bookingPath(id), bookingRecord, json('PATCH', data)),
  remove: (id: string) => request(bookingPath(id), emptyResponse, { method: 'DELETE' }),
}
