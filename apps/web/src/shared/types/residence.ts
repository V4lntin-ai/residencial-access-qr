export interface ResidenceResponse {
  id: number
  neighborhood_id: number
  street: string
  number: string
  additional_info: string | null
  created_at: string
}

export interface ResidenceCreate {
  street: string
  number: string
  additional_info?: string
}

export interface ResidenceUpdate {
  street?: string
  number?: string
  additional_info?: string
}
