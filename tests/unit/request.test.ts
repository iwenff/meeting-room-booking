import { afterEach, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { request } from '@/shared/api/request'

afterEach(() => vi.unstubAllGlobals())

it('различает пустой ответ, повреждённый JSON и ошибку HTTP', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(new Response('{"title":42}'))
    .mockResolvedValueOnce(new Response('{"message":42}', { status: 409 })))

  await expect(request('/api', z.undefined())).resolves.toBeUndefined()
  await expect(request('/api', z.object({ title: z.string() }))).rejects.toMatchObject({ status: 200 })
  await expect(request('/api', z.string())).rejects.toMatchObject({ status: 409, message: 'Не удалось выполнить запрос.' })
})
