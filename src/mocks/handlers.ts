import { delay, http, HttpResponse } from 'msw'
import { bookingDate, bookingPatch } from '../features/bookings/model/booking'
import { BookingError, createBooking, deleteBooking, getBookings, updateBooking } from './db'

async function respond(operation: () => Response | Promise<Response>, latency: boolean) {
  if (latency) await delay(300 + Math.floor(Math.random() * 301))
  try {
    return await operation()
  } catch (error) {
    const status = error instanceof BookingError ? error.status : 500
    const message = error instanceof BookingError ? error.message : 'Не удалось обработать запрос. Попробуйте ещё раз.'
    return HttpResponse.json({ message }, { status })
  }
}

async function parseBody(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    throw new BookingError(400, 'Не удалось прочитать данные запроса.')
  }
}

export function createHandlers(latency: boolean) {
  return [
    http.get('/api/bookings', ({ request }) => respond(() => {
      const result = bookingDate.safeParse(new URL(request.url).searchParams.get('date'))
      if (!result.success) throw new BookingError(400, 'Укажите дату в формате ГГГГ-ММ-ДД.')
      return HttpResponse.json(getBookings(result.data), { status: 200 })
    }, latency)),
    http.post('/api/bookings', ({ request }) => respond(async () => {
      return HttpResponse.json(createBooking(await parseBody(request)), { status: 201 })
    }, latency)),
    http.patch<{ id: string }>('/api/bookings/:id', ({ request, params }) => respond(async () => {
      const result = bookingPatch.safeParse(await parseBody(request))
      if (!result.success) throw new BookingError(400, result.error.issues[0].message)
      return HttpResponse.json(updateBooking(params.id, result.data), { status: 200 })
    }, latency)),
    http.delete<{ id: string }>('/api/bookings/:id', ({ params }) => respond(() => {
      deleteBooking(params.id)
      return new HttpResponse(null, { status: 204 })
    }, latency)),
  ]
}
