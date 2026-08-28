export interface Pagination {
  current_page: number
  first_page_url: string
  from: number
  last_page: number
  last_page_url: string
  links: PaginationLink[]
  next_page_url: string
  path: string
  per_page: number
  prev_page_url: never
  to: number
  total: number
}

export interface PaginationLink {
  url?: string
  label: string
  page?: number
  active: boolean
}
