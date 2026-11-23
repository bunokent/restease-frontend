export type PaymentFrequency = "monthly" | "one_time_payment"

// Inclusion Types
export interface Inclusion {
  id: number
  name: string
  description: string
  created_at: string
}

export interface CreateInclusionRequest {
  name: string
  description: string
}

export interface UpdateInclusionRequest {
  name?: string
  description?: string
}

export interface InclusionResponse {
  data: {
    inclusion: Inclusion
  }
  message: string
}

export interface InclusionListResponse {
  data: {
    inclusions: Inclusion[]
  }
  message: string
}

// Service Package Types

export interface Casket {
  id: number
  type: string
  color: string
  size: string
  price: number
  image_path?: string | null
  image_paths?: string[] | null
}

export interface ServicePackage {
  id: number
  casket_id: number | null
  includes_cremation: boolean
  name: string
  description: string
  status: "active" | "inactive"
  available_payment_frequencies: PaymentFrequency[]
  price: string
  base_price: string
  discount: string
  one_time_payment_discount: string | null
  created_at: string
  casket?: Casket
  inclusions?: Inclusion[]
  inclusions_count?: number
}

export interface CreateServicePackageRequest {
  casket_id: number | null
  includes_cremation: boolean
  name: string
  description: string
  status?: "active" | "inactive"
  available_payment_frequencies: PaymentFrequency[]
  price: number
  base_price: number
  discount: number
  one_time_payment_discount?: number | null
  inclusion_ids: number[]
}

export interface UpdateServicePackageRequest extends Partial<CreateServicePackageRequest> {}

export interface ServicePackageResponse {
  data: ServicePackage
  message: string
}

export interface ServicePackageListResponse {
  data: {
    service_packages: ServicePackage[]
  }
  meta?: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
  message: string
}

export interface ServicePackageFilters {
  page?: number
  limit?: number
  status?: "active" | "inactive"
  casket_id?: number | string
  search?: string
  sort_by?: "created_at" | "name" | "price" | "base_price"
  sort_order?: "asc" | "desc"
}
