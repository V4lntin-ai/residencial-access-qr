export type UserRole = 'ADMIN' | 'GUARD' | 'RESIDENT'

export interface AuthUser {
  id: number
  full_name: string
  email: string
  role: UserRole
  neighborhood_id: number
}

export interface TokenResponse {
  access_token: string
  token_type: string
  user: AuthUser
}

export interface LoginCredentials {
  email: string
  password: string
}
