import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import { afterEach, expect, it, vi } from 'vitest'
import { BookingForm } from '../../src/features/bookings/components/BookingForm'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('показывает ошибку интервала и сохраняет название', async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]')))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BookingForm now={new Date(2026, 11, 3, 8, 30)} onClose={vi.fn()} onDirty={vi.fn()} onPending={vi.fn()} onCreated={vi.fn()} onSaved={vi.fn()}
        initial={{ date: '2026-12-03', start: '11:00', end: '10:00', title: 'Планирование' }} />
    </QueryClientProvider>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
  await waitFor(() => expect(screen.getByText('Окончание должно быть позже начала.')).toBeVisible())
  expect(screen.getByLabelText('Название')).toHaveValue('Планирование')
})
