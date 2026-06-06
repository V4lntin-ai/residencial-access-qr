import { createContext, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { authApi } from '@/shared/api/auth'
import { setAccessToken } from '@/shared/api/client'
import type { AuthUser, LoginCredentials } from '@/shared/types/auth'

interface AuthContextValue {
  user: AuthUser | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  logout: () => Promise<void>
  setSession: (accessToken: string, user: AuthUser) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const didInit = useRef(false)

  const clearSession = useCallback(() => {
    setAccessToken(null)
    setUser(null)
  }, [])

  // Intenta restaurar sesión al montar (refresh silencioso)
  useEffect(() => {
    if (didInit.current) return
    didInit.current = true

    authApi
      .refresh()
      .then((data: { access_token: string; user: AuthUser }) => {
        setAccessToken(data.access_token)
        setUser(data.user)
      })
      .catch(() => {
        // Sin sesión previa — normal en primer acceso
      })
      .finally(() => setIsLoading(false))
  }, [])

  // Escucha el evento que dispara el interceptor cuando el refresh falla
  useEffect(() => {
    const handler = () => clearSession()
    window.addEventListener('auth:logout', handler)
    return () => window.removeEventListener('auth:logout', handler)
  }, [clearSession])

  const login = useCallback(async (credentials: LoginCredentials) => {
    const data = await authApi.login(credentials)
    setAccessToken(data.access_token)
    setUser(data.user)
  }, [])

  const setSession = useCallback((accessToken: string, user: AuthUser) => {
    setAccessToken(accessToken)
    setUser(user)
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      clearSession()
    }
  }, [clearSession])

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        setSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
