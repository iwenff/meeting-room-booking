import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { server } from '../../src/mocks/server'

const base = new URL('/api/bookings', window.location.href).href
const date = '2026-12-10'
const input = { date, start: '09:00', end: '10:00', title: 'Тест API' }
const listUrl = `${base}?date=${date}`
const write = (method: string, url: string, data: unknown) =>
  fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })

beforeAll(() => server.listen())
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 3, 8, 30))
  localStorage.clear()
})
afterEach(() => { server.resetHandlers(); vi.restoreAllMocks(); vi.useRealTimers() })
afterAll(() => server.close())

it('возвращает 200, 201, 204, 400, 404 и 409 и применяет частичный PATCH', async () => {
  expect((await fetch(base)).status).toBe(400)
  expect((await fetch(listUrl)).status).toBe(200)
  expect((await write('POST', base, { ...input, end: '07:00' })).status).toBe(400)
  expect((await write('POST', base, { ...input, end: '11:01' })).status).toBe(400)
  expect((await write('POST', base, { ...input, end: '09:29' })).status).toBe(400)
  const response = await write('POST', base, input)
  expect(response.status).toBe(201)
  const { id } = await response.json()
  expect((await write('POST', base, input)).status).toBe(409)
  expect((await write('PATCH', `${base}/missing`, { title: 'Нет записи' })).status).toBe(404)
  expect((await write('PATCH', `${base}/${id}`, { end: '11:01' })).status).toBe(400)
  expect((await write('PATCH', `${base}/${id}`, { end: '09:29' })).status).toBe(400)
  const updated = await write('PATCH', `${base}/${id}`, { title: 'Изменено' })
  expect(updated.status).toBe(200)
  expect(await updated.json()).toMatchObject({ ...input, title: 'Изменено' })
  expect((await fetch(`${base}/${id}`, { method: 'DELETE' })).status).toBe(204)
  expect((await fetch(`${base}/${id}`, { method: 'DELETE' })).status).toBe(404)
})

it('сохраняет только одну из двух одновременных конфликтующих записей', async () => {
  const results = await Promise.all([write('POST', base, input), write('POST', base, input)])
  expect(results.map(({ status }) => status).sort()).toEqual([201, 409])
})

it('возвращает 500 при недоступности хранилища', async () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage unavailable') })
  expect((await fetch(listUrl)).status).toBe(500)
})
