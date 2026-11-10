import { api } from "@/lib/axios.ts"
import type {
  Client,
  ClientPackage,
  PaymentInvoice,
  ServicePackage,
} from "@/types/plan.type.ts"

/** A client's single review of the service (mirrors `ReviewResource`). */
export interface Review {
  id: string
  client_id: string
  rating: number
  comment: string | null
  created_at: string | null
  updated_at: string | null
}

export interface ReviewPayload {
  rating: number
  comment?: string | null
}

/**
 * Client-facing service mirroring the mobile app's clientService.
 * Wraps the existing plan API endpoints used by the client portal.
 */
export const clientService = {
  /**
   * `GET /api/plan/client/data` — the authenticated client's full profile.
   * Uses the session's own client record, so the UI never has to know or
   * store a client id.
   */
  getClientData: async (): Promise<Client> => {
    try {
      const response = await api.get<{ data: Client }>("/api/plan/client/data")
      return response.data.data
    } catch (error: any) {
      console.error("Error fetching client data:", error)
      throw error.response?.data || error
    }
  },

  /** `GET /api/plan/service-package` — every published service package. */
  getAvailablePackages: async (): Promise<ServicePackage[]> => {
    try {
      const response = await api.get<{
        data: { service_packages: ServicePackage[] }
      }>("/api/plan/service-package")
      return response.data?.data?.service_packages ?? []
    } catch (error: any) {
      console.error("Error fetching available packages:", error)
      throw error.response?.data || error
    }
  },

  /** `GET /api/plan/client/payment-invoices/{detailId}` — invoices for a package detail. */
  getPaymentInvoices: async (
    clientPackageDetailId: number
  ): Promise<PaymentInvoice[]> => {
    try {
      const response = await api.get<{ data: PaymentInvoice[] }>(
        `/api/plan/client/payment-invoices/${clientPackageDetailId}`
      )
      return response.data.data
    } catch (error: any) {
      console.error("Error fetching payment invoices:", error)
      throw error.response?.data || error
    }
  },

  /** `POST /api/plan/client/payment-invoices/{invoiceId}/process-payment`. */
  processPayment: async (
    invoiceId: number,
    payload: {
      amount_paid: number
      payment_method: "gcash" | "credit_card" | "cash" | "bank_transfer"
      reference_number?: string | null
      notes?: string | null
    }
  ): Promise<{ invoices: PaymentInvoice[] }> => {
    try {
      const response = await api.post<{ data: { invoices: PaymentInvoice[] } }>(
        `/api/plan/client/payment-invoices/${invoiceId}/process-payment`,
        payload
      )
      return response.data.data
    } catch (error: any) {
      console.error("Error processing payment:", error)
      throw error.response?.data || error
    }
  },

  /**
   * `GET /api/reviews/me` — the authenticated client's review. The backend
   * returns `null` until the client files one.
   */
  getMyReview: async (): Promise<Review | null> => {
    try {
      const response = await api.get<{ data: { review: Review | null } }>(
        "/api/reviews/me"
      )
      return response.data?.data?.review ?? null
    } catch (error: any) {
      console.error("Error fetching review:", error)
      throw error.response?.data || error
    }
  },

  /** `POST /api/reviews/create` — file the client's review (one per client). */
  createReview: async (payload: ReviewPayload): Promise<Review> => {
    try {
      const response = await api.post<{ data: { review: Review } }>(
        "/api/reviews/create",
        payload
      )
      return response.data.data.review
    } catch (error: any) {
      console.error("Error submitting review:", error)
      throw error.response?.data || error
    }
  },

  /** `PATCH /api/reviews/{id}/update` — edit an already filed review. */
  updateReview: async (id: string, payload: ReviewPayload): Promise<Review> => {
    try {
      const response = await api.patch<{ data: { review: Review } }>(
        `/api/reviews/${id}/update`,
        payload
      )
      return response.data.data.review
    } catch (error: any) {
      console.error("Error updating review:", error)
      throw error.response?.data || error
    }
  },
}

export type { Client, ClientPackage, PaymentInvoice, ServicePackage }
