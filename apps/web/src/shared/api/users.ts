import { api } from './client'
import type { UserResponse, UserCreate, UserStatus } from '../types/user'

export const usersApi = {
  async list(): Promise<UserResponse[]> {
    const { data } = await api.get('/users')
    return data
  },

  async create(body: UserCreate): Promise<UserResponse> {
    const { data } = await api.post('/users', body)
    return data
  },

  async updateStatus(id: number, status: UserStatus): Promise<UserResponse> {
    const { data } = await api.patch(`/users/${id}/status`, { status })
    return data
  },
}
