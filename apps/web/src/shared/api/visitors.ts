import { api } from './client'
import type { VisitorResponse, VisitorCreate, VisitorUpdate } from '../types/visitor'

export const visitorsApi = {
  async list(): Promise<VisitorResponse[]> {
    const { data } = await api.get('/visitors')
    return data
  },

  async create(body: VisitorCreate): Promise<VisitorResponse> {
    const { data } = await api.post('/visitors', body)
    return data
  },

  async update(id: number, body: VisitorUpdate): Promise<VisitorResponse> {
    const { data } = await api.put(`/visitors/${id}`, body)
    return data
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/visitors/${id}`)
  },
}
