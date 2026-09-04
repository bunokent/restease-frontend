export interface Announcement {
  id: string | number
  title: string
  content: string
  type: "general" | "special_offer" | "update" | "event"
  publish_date: string // ISO date string
  expiry_date: string // ISO date string
  status: "draft" | "active" | "archived"
  is_pinned: boolean
  created_at: string
  updated_at: string
}

export interface CreateAnnouncementRequest {
  title: string
  content: string
  type: "general" | "special_offer" | "update" | "event"
  publish_date: string // ISO date string or YYYY-MM-DD HH:mm:ss
  expiry_date: string // ISO date string or YYYY-MM-DD HH:mm:ss
  status?: "draft" | "active" | "archived"
  is_pinned?: boolean
}

export interface UpdateAnnouncementRequest {
  title?: string
  content?: string
  type?: "general" | "special_offer" | "update" | "event"
  publish_date?: string
  expiry_date?: string
  status?: "draft" | "active" | "archived"
  is_pinned?: boolean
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
