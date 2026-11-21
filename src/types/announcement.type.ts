export interface Announcement {
  id: string | number
  title: string
  content: string
  type: "general" | "special_offer" | "update" | "event"
  type_label: string
  publish_date: string
  expiry_date: string
  status: "draft" | "active" | "archived"
  status_label: string
  is_global: boolean
  is_pinned: boolean
  roles?: AnnouncementRole[]
  created_at: string
  updated_at: string
}

// ISO date string or YYYY-MM-DD HH:mm:ss for stringed date values
export interface CreateAnnouncementRequest {
  title: string
  content: string
  type: "general" | "special_offer" | "update" | "event"
  publish_date: string
  expiry_date: string
  status?: "draft" | "active" | "archived"
  is_pinned?: boolean
  is_global?: boolean
  role_ids: (string | number)[]
}
export interface AnnouncementRole {
  id: string | number
  name: string
}

export interface UpdateAnnouncementRequest {
  title?: string
  content?: string
  type?: "general" | "special_offer" | "update" | "event"
  publish_date?: string
  expiry_date?: string
  status?: "draft" | "active" | "archived"
  is_pinned?: boolean
  is_global?: boolean
  role_ids?: (string | number)[]
}

export interface AnnouncementFilters {
  type?: "general" | "special_offer" | "update" | "event"
  status?: "draft" | "active" | "archived"
  is_pinned?: boolean
  search?: string
  from_date?: string
  to_date?: string
  limit?: number
  page?: number
  sort_by?: "created_at" | "publish_date" | "expiry_date" | "title" | "type"
  sort_order?: "asc" | "desc"
}

/** Envelope returned by single-announcement endpoints. */
export interface AnnouncementResponse {
  data: {
    announcement: Announcement
  }
  message: string
}

/** Envelope returned by collection endpoints. */
export interface AnnouncementListResponse {
  data: {
    announcements: Announcement[]
    meta?: {
      current_page: number
      last_page: number
      per_page: number
      total: number
    }
  }
  message: string
}
