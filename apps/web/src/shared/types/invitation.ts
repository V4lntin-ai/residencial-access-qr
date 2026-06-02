import type { InvitationType } from './access'

export type { InvitationType }

export type InvitationStatus = 'active' | 'expired' | 'revoked' | 'exhausted'

export interface VehicleCreate {
  brand: string
  model: string
  color: string
  license_plate: string
}

export interface VehicleResponse {
  id: number
  brand: string
  model: string
  color: string
  license_plate: string
}

export interface InvitationResponse {
  id: number
  token: string
  invitation_type: InvitationType
  status: InvitationStatus
  reason: string
  notes: string | null
  valid_from: string
  valid_until: string
  schedule_start: string | null
  schedule_end: string | null
  max_uses: number | null
  use_count: number
  recurrence: Record<string, unknown> | null
  visitor_id: number | null
  visitor_name: string | null
  vehicle: VehicleResponse | null
  created_at: string
}

export interface QRTokenResponse {
  qr_token: string
  invitation_id: number
  token: string
  valid_until: string
}

export interface InvitationCreate {
  invitation_type: InvitationType
  reason: string
  notes?: string
  valid_from: string
  valid_until: string
  schedule_start?: string
  schedule_end?: string
  max_uses?: number
  visitor_id?: number
  visitor_name?: string
  vehicle?: VehicleCreate
}
