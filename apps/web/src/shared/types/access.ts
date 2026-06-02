export type AccessResult =
  | 'authorized'
  | 'expired'
  | 'not_yet_valid'
  | 'revoked'
  | 'exhausted'
  | 'out_of_schedule'
  | 'not_found'
  | 'invalid_token'
  | 'denied'

export type AccessEventType = 'entry' | 'exit'

export type InvitationType =
  | 'occasional'
  | 'frequent'
  | 'external_service'
  | 'delivery'
  | 'transport'
  | 'emergency'
  | 'domestic'
  | 'recurring'

export interface VehicleInfo {
  brand: string
  model: string
  color: string
  license_plate: string
}

export interface InvitationInfo {
  id: number
  invitation_type: InvitationType
  reason: string
  visitor_name: string | null
  valid_from: string
  valid_until: string
  schedule_start: string | null
  schedule_end: string | null
  use_count: number
  max_uses: number | null
  vehicle: VehicleInfo | null
}

export interface ResidentInfo {
  full_name: string
  address: string
}

export interface ScanResponse {
  event_id: number
  result: AccessResult
  result_message: string
  authorized: boolean
  event_type: AccessEventType
  scanned_at: string
  invitation: InvitationInfo | null
  resident: ResidentInfo | null
}

export interface AccessEventResponse {
  id: number
  result: AccessResult
  result_message: string
  event_type: AccessEventType
  scanned_token: string | null
  guard_notes: string | null
  invitation: InvitationInfo | null
  created_at: string
}

export const INVITATION_TYPE_LABELS: Record<InvitationType, string> = {
  occasional:       'Visita ocasional',
  frequent:         'Visitante frecuente',
  external_service: 'Servicio externo',
  delivery:         'Repartidor',
  transport:        'Uber / Transporte',
  emergency:        'Emergencia',
  domestic:         'Personal doméstico',
  recurring:        'Acceso recurrente',
}
