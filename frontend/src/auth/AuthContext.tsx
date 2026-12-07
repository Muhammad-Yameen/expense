import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, TOKEN_KEY } from '../lib/api'
import type { User } from '../types'

interface AuthState {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  register: (data: Record<string, string>) => Promise<User>
  logout: () => Promise<void>
  setUser: (u: User) => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => !!localStorage.getItem(TOKEN_KEY))

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return
    api.get('/auth/me')
      .then((r) => setUser(r.data.user))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false))
  }, [])

  const accept = (data: { user: User; token: string }) => {
    qc.clear() // never show the previous account's cached data
    localStorage.setItem(TOKEN_KEY, data.token)
    setUser(data.user)
    return data.user
  }

  const login = useCallback(async (email: string, password: string) =>
    accept((await api.post('/auth/login', { email, password })).data), []) // eslint-disable-line react-hooks/exhaustive-deps

  const register = useCallback(async (data: Record<string, string>) =>
    accept((await api.post('/auth/register', data)).data), [])

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout') } catch { /* token may already be gone */ }
    localStorage.removeItem(TOKEN_KEY)
    qc.clear()
    setUser(null)
  }, [qc])

  return <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

export const homeFor = (u: User) => (u.role === 'admin' ? '/admin' : '/app')
