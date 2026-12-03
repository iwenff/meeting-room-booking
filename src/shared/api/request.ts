import { z } from 'zod'

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

const errorBody = z.object({ message: z.string() })

export async function request<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init)
  if (response.status === 204) {
    const result = schema.safeParse(undefined)
    if (result.success) return result.data
    throw new ApiError(response.status, 'Сервер вернул пустой ответ.')
  }

  let body: unknown
  try {
    body = await response.json()
  } catch (error) {
    if (init?.signal?.aborted) throw error
  }
  if (!response.ok) {
    const result = errorBody.safeParse(body)
    throw new ApiError(response.status, result.success ? result.data.message : 'Не удалось выполнить запрос.')
  }

  const result = schema.safeParse(body)
  if (!result.success) throw new ApiError(response.status, 'Сервер вернул данные в неожиданном формате.')
  return result.data
}
