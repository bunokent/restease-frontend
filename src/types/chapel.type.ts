export type ChapelStatus = "available" | "unavailable" | "maintenance"

export interface Chapel {
  id: string
  name: string
  code: string
  address: string
  price: number
  status: ChapelStatus
}

export interface ChapelSchedule {
  id: string
  case_number: string
  status: string
  wake_start_date: string | null
  interment_date: string | null
  interment_time: string | null
  interment_place: string | null
  deceased: {
    first_name: string | null
    last_name: string | null
  } | null
}

export interface ChapelSchedulesResponse {
  data: {
    chapel: Chapel
    schedules: ChapelSchedule[]
  }
  message: string
}

export interface CreateChapelRequest {
  name: string
  code: string
  address: string
  price: number
  status: ChapelStatus
}

export type UpdateChapelRequest = CreateChapelRequest

/** Envelope returned by single-chapel endpoints. */
export interface ChapelResponse {
  data: {
    chapel: Chapel
  }
  message: string
}

/** Envelope returned by the collection endpoint. */
export interface ChapelListResponse {
  data: {
    chapels: Chapel[]
  }
  message: string
}

/** Query used to ask which chapels are free for a wake span. */
export interface AvailableChapelsParams {
  wake_start_date: string
  interment_date: string
  /** Ignore this case's own reservation (used when editing a case). */
  exclude_case_id?: string
}
