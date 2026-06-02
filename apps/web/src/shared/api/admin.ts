import { api } from './client'
import type { StatsResponse } from '../types/admin'
import type { InvitationResponse, InvitationStatus } from '../types/invitation'

export const adminApi = {
  async getStats(): Promise<StatsResponse> {
    const { data } = await api.get('/admin/stats')
    return data
  },

  async listInvitations(params?: {
    limit?: number
    offset?: number
    status?: InvitationStatus
  }): Promise<InvitationResponse[]> {
    const { data } = await api.get('/admin/invitations', { params })
    return data
  },

  async revokeInvitation(id: number): Promise<InvitationResponse> {
    const { data } = await api.patch(`/admin/invitations/${id}/revoke`)
    return data
  },
}
