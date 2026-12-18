import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from './api'
import { useToast } from '../components/Toast'
import type { Category, ModuleLimit, PaymentSource, Policy, PolicySummary } from '../types'

/** GET an endpoint. The query key is the URL plus its params. */
export function useApi<T>(url: string, params?: Record<string, unknown>, enabled = true) {
  return useQuery<T>({
    queryKey: [url, params ?? {}],
    queryFn: async () => (await api.get(url, { params })).data,
    enabled,
    placeholderData: keepPreviousData,
  })
}

/** POST/PUT/PATCH/DELETE, then refresh the listed queries and show a toast. */
export function useApiMutation<V = unknown, R = unknown>(
  fn: (vars: V) => Promise<R>,
  opts: { invalidate?: string[]; success?: string; onSuccess?: (r: R) => void; onError?: (e: unknown) => boolean | void } = {},
) {
  const qc = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: fn,
    onSuccess: (r) => {
      for (const key of opts.invalidate ?? []) qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith(key) })
      if (opts.success) toast(opts.success)
      opts.onSuccess?.(r)
    },
    onError: (e) => {
      if (opts.onError?.(e) === true) return
      toast(errorMessage(e), 'error')
    },
  })
}

export const useCategories = () => useApi<Category[]>('/categories')
export const usePaymentSources = () => useApi<PaymentSource[]>('/payment-sources')
export const usePlanLimits = () => useApi<Record<string, ModuleLimit>>('/plan-limits')
export const usePolicies = () => useApi<PolicySummary[]>('/public/policies')
export const usePolicy = (slug: string) => useApi<Policy>(`/public/policies/${slug}`, undefined, !!slug)

export { api }
