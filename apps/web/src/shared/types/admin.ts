import type { AccessResult, InvitationType } from './access'

export interface DayCount {
  day: string
  count: number
}

export interface ResultCount {
  result: AccessResult
  label: string
  count: number
}

export interface TypeCount {
  invitation_type: InvitationType
  count: number
}

export interface StatsResponse {
  events_today: number
  events_authorized_today: number
  events_denied_today: number
  active_invitations: number
  events_last_7_days: DayCount[]
  events_by_result: ResultCount[]
  events_by_type: TypeCount[]
}
