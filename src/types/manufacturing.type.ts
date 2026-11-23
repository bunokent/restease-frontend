/**
 *  =============== REQUESTS =======================
 */

export interface CreateCasketRequest {
  type: string
  color: string
  size: string
  price: number
}

export interface UpdateCasketRequest {
  type?: string
  color?: string
  size?: string
  price?: number
}

export interface CreateJobOrderRequest {
  casket_id: number
  carpenter_id?: string
  painter_id?: string
  designer_id?: string
  deadline: string
  custom_size?: string
  custom_color?: string
  custom_price?: number
}

export interface UpdateJobOrderRequest {
  deadline?: string
  carpenter_id?: string
  painter_id?: string
  designer_id?: string
  custom_size?: string
  custom_color?: string
  custom_price?: number
  status?: ManufacturedCasketStatus
}

export interface RequestProductionRequest {
  quantity: number
  carpenter_id?: string
  painter_id?: string
  designer_id?: string
  deadline: string
  custom_size?: string
  custom_color?: string
  custom_price?: number
  /** Per-worker rates; default to the casket's active rates server-side. */
  carpenter_rate?: number
  painter_rate?: number
  designer_rate?: number
  /** When true, the job is flagged urgent and shown first in red on worker pages. */
  is_urgent?: boolean
}

export interface CarpentRequest {
  carpenter_id: string
}

export interface PaintRequest {
  painter_id: string
}

export interface DesignRequest {
  designer_id: string
}

/**
 *  =============== BASE TYPES =======================
 */

export interface Casket {
  id: number
  type: string
  color: string
  size: string
  price: number
  created_at: string
  updated_at: string | null
  casket_requests?: CasketRequest[]
  image_path?: string | null
  image_paths?: string[] | null
}

export interface CasketRequest {
  id: number
  casket_id: number
  deadline: string
  custom_size: string | null
  custom_color: string | null
  custom_price: number | null
  created_at: string
  updated_at: string | null
  is_urgent: boolean
  casket?: Casket
  manufactured_casket?: ManufacturedCasket
}

/**
 * Compact job-order reference attached to a request item.
 * Mirrors the backend `RequestItem::job_order` accessor.
 */
export interface JobOrderSummary {
  id: number
  serial_num: string | null
  status: ManufacturedCasketStatus | null
  casket_name: string | null
  deadline: string | null
}

// ✅ Status union — matches backend enum
export type ManufacturedCasketStatus =
  | "pending"
  | "carpenter_accepted"
  | "carpented"
  | "painter_accepted"
  | "painted"
  | "designer_accepted"
  | "done"

/**
 * Minimal employee shape (as returned by the API resource)
 */
export interface ManufacturingEmployee {
  id: string
  f_name: string
  l_name: string
  m_name?: string
}

export interface ManufacturedCasket {
  id: number
  created_by: string | null
  painted_by: string | null
  designed_by: string | null
  created_by_admin: string | null
  casket_request_id: number
  serial_num: string
  status: ManufacturedCasketStatus

  // Completion timestamps
  carpented: string | null
  painted: string | null
  designed: string | null

  // ✅ Acceptance timestamps
  carpenter_accepted_at: string | null
  painter_accepted_at: string | null
  designer_accepted_at: string | null

  // Image paths
  carpenter_image_path: string | null
  painter_image_path: string | null
  designer_image_path: string | null

  created_at: string
  updated_at: string | null

  // Relationships
  casket_request?: CasketRequest
  carpenter?: ManufacturingEmployee | null
  painter?: ManufacturingEmployee | null
  designer?: ManufacturingEmployee | null
  admin_creator?: ManufacturingEmployee | null
}

export interface CasketOption {
  value: number
  label: string
  type: string
  color: string
  size: string
  price: number
  /** Pieces on hand; 0 (or less) means out of stock. */
  stock: number
}
