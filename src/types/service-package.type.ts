export type PaymentFrequency = "monthly" | "quarterly" | "annually" | "one-time"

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
}

export interface ServicePackage {
  id: number
  casket_id: number
  name: string
  description: string
  status: "active" | "inactive"
  available_payment_frequencies: PaymentFrequency[]
  price: string
  base_price: string
  created_at: string
  casket?: Casket
  inclusions?: Inclusion[]
}

export interface CreateServicePackageRequest {
  casket_id: number
  name: string
  description: string
  terms?: string
  payment_frequency: PaymentFrequency
  price: number
  base_price: number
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
  message: string
}
