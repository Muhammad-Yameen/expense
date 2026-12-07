import axios, { AxiosError } from 'axios'

export const TOKEN_KEY = 'em_token'

export const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL ?? ''}/api`,
  headers: { Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (error: AxiosError) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY)
      if (!location.pathname.startsWith('/login')) location.href = '/login'
    }
    return Promise.reject(error)
  },
)

type ErrorBody = { message?: string; errors?: Record<string, string[]> }

/** A readable message from any API error. */
export function errorMessage(err: unknown): string {
  const e = err as AxiosError<ErrorBody>
  const body = e?.response?.data
  if (body?.errors) return Object.values(body.errors).flat()[0] ?? 'Please check the form.'
  if (body?.message) return body.message
  if (e?.message === 'Network Error') return 'Cannot reach the server. Is the API running?'
  return 'Something went wrong. Please try again.'
}

/** Field errors from a 422 response, keyed by field name. */
export function fieldErrors(err: unknown): Record<string, string> {
  const errors = (err as AxiosError<ErrorBody>)?.response?.data?.errors ?? {}
  return Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, v[0]]))
}

export function isLimitError(err: unknown): boolean {
  const e = err as AxiosError<{ error?: string }>
  return e?.response?.status === 403 && e.response.data?.error === 'limit_exceeded'
}
