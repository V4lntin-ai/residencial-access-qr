import { api } from './client'
import type { ScanResponse, AccessEventResponse, AccessEventType } from '../types/access'

export const accessApi = {
  scan: (payload: { qr_token: string; event_type: AccessEventType; guard_notes?: string }) =>
    api.post<ScanResponse>('/access/scan', payload).then((r) => r.data),

  listMyEvents: (params?: {
    limit?: number
    offset?: number
    result?: string
    event_type?: string
    date_from?: string
    date_to?: string
  }) => api.get<AccessEventResponse[]>('/access/events', { params }).then((r) => r.data),

  listAllEvents: (params?: {
    limit?: number
    offset?: number
    result?: string
    event_type?: string
    date_from?: string
    date_to?: string
  }) => api.get<AccessEventResponse[]>('/access/events/all', { params }).then((r) => r.data),
}
