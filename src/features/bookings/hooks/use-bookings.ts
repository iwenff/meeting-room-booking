import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/api/request'
import { bookingsApi } from '../api/bookings'
import type { BookingInput } from '../model/booking'

const bookingKey = (date: string) => ['bookings', date] as const

function bookingQuery(date: string) {
  return {
    queryKey: bookingKey(date),
    queryFn: ({ signal }: { signal: AbortSignal }) => bookingsApi.list(date, signal),
    staleTime: 30_000,
  }
}

export function useBookings(date: string, enabled = true) {
  return useQuery({ ...bookingQuery(date), enabled })
}

export function useBookingDays(dates: string[]) {
  return useQueries({ queries: dates.map(bookingQuery) })
}

type Change =
  | { type: 'create'; data: BookingInput }
  | { type: 'update'; id: string; previousDate: string; data: BookingInput }
  | { type: 'delete'; id: string; date: string }

export function useBookingChange(onCreated?: (id: string) => void) {
  const client = useQueryClient()
  const refresh = (dates: string[]) => Promise.all(
    [...new Set(dates)].map((date) => client.invalidateQueries({ queryKey: bookingKey(date), exact: true })),
  )
  return useMutation({
    mutationFn: async (change: Change) => {
      switch (change.type) {
        case 'create': return bookingsApi.create(change.data)
        case 'update': return bookingsApi.update(change.id, change.data)
        case 'delete': return bookingsApi.remove(change.id)
      }
    },
    onSuccess: (booking, change) => {
      if (change.type === 'create' && booking) onCreated?.(booking.id)
      if (change.type === 'delete') return refresh([change.date])
      if (change.type === 'update') return refresh([change.previousDate, change.data.date])
      return refresh([change.data.date])
    },
    onError: (error, change) => {
      if (error instanceof ApiError && error.status === 409 && change.type !== 'delete') {
        return refresh([change.data.date])
      }
    },
  })
}
