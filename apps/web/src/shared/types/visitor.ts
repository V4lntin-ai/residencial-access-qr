export interface VisitorResponse {
  id: number
  resident_id: number
  full_name: string
  phone: string | null
  photo_url: string | null
  created_at: string
}

export interface VisitorCreate {
  full_name: string
  phone?: string
}

export interface VisitorUpdate {
  full_name?: string
  phone?: string
}
