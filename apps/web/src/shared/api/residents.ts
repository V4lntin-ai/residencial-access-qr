import { api } from './client'

export interface ResidentProfile {
  id: number
  user_id: number
  full_name: string
  email: string
  phone: string | null
  residence: { id: number; street: string; number: string; additional_info: string | null }
  created_at: string
}

export const residentsApi = {
  getMe: (): Promise<ResidentProfile> =>
    api.get('/residents/me').then((r) => r.data),

  updateMe: (body: { full_name?: string; phone?: string }): Promise<ResidentProfile> =>
    api.patch('/residents/me', body).then((r) => r.data),

  changePassword: (body: { current_password: string; new_password: string }): Promise<void> =>
    api.patch('/auth/change-password', body).then(() => undefined),
}
