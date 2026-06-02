import type { UserRole } from './auth'

export type { UserRole }

export type UserStatus = 'active' | 'inactive' | 'suspended'

export interface UserResponse {
  id: number
  email: string
  full_name: string
  phone: string | null
  role: UserRole
  status: UserStatus
  neighborhood_id: number
  created_at: string
}

export interface UserCreate {
  email: string
  password: string
  full_name: string
  phone?: string
  role: UserRole
  residence_id?: number
  shift?: string
  booth?: string
}
