import { api } from './client'
import type { InvitationResponse, InvitationCreate, QRTokenResponse, InvitationStatus } from '../types/invitation'

export const invitationsApi = {
  async list(status?: InvitationStatus): Promise<InvitationResponse[]> {
    const { data } = await api.get('/invitations', {
      params: status ? { status } : undefined,
    })
    return data
  },

  async create(body: InvitationCreate): Promise<InvitationResponse> {
    const { data } = await api.post('/invitations', body)
    return data
  },

  async get(id: number): Promise<InvitationResponse> {
    const { data } = await api.get(`/invitations/${id}`)
    return data
  },

  async getQR(id: number): Promise<QRTokenResponse> {
    const { data } = await api.get(`/invitations/${id}/qr`)
    return data
  },

  async revoke(id: number): Promise<InvitationResponse> {
    const { data } = await api.patch(`/invitations/${id}/revoke`)
    return data
  },
}
