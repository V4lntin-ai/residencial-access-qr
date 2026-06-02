import { api } from './client'
import type { ResidenceResponse, ResidenceCreate, ResidenceUpdate } from '../types/residence'

export const residencesApi = {
  async list(): Promise<ResidenceResponse[]> {
    const { data } = await api.get('/residences')
    return data
  },

  async create(body: ResidenceCreate): Promise<ResidenceResponse> {
    const { data } = await api.post('/residences', body)
    return data
  },

  async update(id: number, body: ResidenceUpdate): Promise<ResidenceResponse> {
    const { data } = await api.put(`/residences/${id}`, body)
    return data
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/residences/${id}`)
  },
}
