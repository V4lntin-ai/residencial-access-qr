import { api } from './client'
import type { LoginCredentials, TokenResponse, AuthUser } from '../types/auth'

export interface NeighborhoodOption {
  id: number
  name: string
}

export interface RegisterPayload {
  email: string
  password: string
  full_name: string
  phone?: string
  neighborhood_id: number
  street: string
  number: string
}

export const authApi = {
  login: (credentials: LoginCredentials) =>
    api.post<TokenResponse>('/auth/login', credentials).then((r) => r.data),

  register: (payload: RegisterPayload) =>
    api.post<TokenResponse>('/auth/register', payload).then((r) => r.data),

  listNeighborhoods: () =>
    api.get<NeighborhoodOption[]>('/neighborhoods/public').then((r) => r.data),

  refresh: () =>
    api.post<TokenResponse>('/auth/refresh').then((r) => r.data),

  logout: () =>
    api.post('/auth/logout'),

  me: () =>
    api.get<AuthUser>('/auth/me').then((r) => r.data),
}
