/**
 *  =============== REQUESTS =======================
 */

export interface SupplierRequest {
  name: string
  email: string
  contact_person: string
  contact_number: string
  address: string
  since: number | undefined
}

/**
 *  =============== BASE TYPE =======================
 */
export interface Supplier {
  id: string
  name: string
  email: string
  contact_person: string
  contact_number: string
  address: string
  since: number
}
