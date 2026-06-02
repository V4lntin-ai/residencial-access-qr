import { api } from './client'
import type { LoginCredentials, TokenResponse, AuthUser } from '../types/auth'

export const authApi = {
  login: (credentials: LoginCredentials) =>
    api.post<TokenResponse>('/auth/login', credentials).then((r) => r.data),

  refresh: () =>
    api.post<TokenResponse>('/auth/refresh').then((r) => r.data),

  logout: () =>
    api.post('/auth/logout'),

  me: () =>
    api.get<AuthUser>('/auth/me').then((r) => r.data),
}
