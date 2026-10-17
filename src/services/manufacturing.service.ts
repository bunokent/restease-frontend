import { api } from "@/lib/axios.ts"
import type {
  CreateCasketRequest,
  UpdateCasketRequest,
  CreateJobOrderRequest,
  UpdateJobOrderRequest,
  RequestProductionRequest,
  CarpentRequest,
  PaintRequest,
  DesignRequest,
  Casket,
  CasketRequest,
  CasketOption,
} from "@/types/manufacturing.type.ts"
import type { AxiosError } from "axios"

// ══════════════════════════════════════════════
// SHARED TYPES
// ══════════════════════════════════════════════

export interface WorkerOption {
  value: string
  label: string
}

export interface RequestProductionResponse {
  message: string
  count: number
}

export interface BulkDeleteResponse {
  message: string
  deleted: number
  blocked: string[]
}

export interface DateRangeParams {
  from?: string
  to?: string
}

// ══════════════════════════════════════════════
// HELPER: Build query string for date range
// ══════════════════════════════════════════════
function dateQuery(params?: DateRangeParams): string {
  if (!params) return ""
  const q = new URLSearchParams()
  if (params.from) q.set("from", params.from)
  if (params.to) q.set("to", params.to)
  const s = q.toString()
  return s ? `?${s}` : ""
}

// ══════════════════════════════════════════════
// 1. CASKET CATALOG
// ══════════════════════════════════════════════

export const fetchCaskets = async (): Promise<Casket[]> => {
  try {
    const response = await api.get("/api/manufacturing/caskets")
    if (response.status === 200) return response.data.data
    throw new Error("Failed to fetch caskets")
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchCasketOptions = async (): Promise<CasketOption[]> => {
  try {
    const response = await api.get("/api/manufacturing/caskets/options")
    if (response.status === 200) return response.data.data
    throw new Error("Failed to fetch casket options")
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchCasket = async (id: number): Promise<Casket> => {
  try {
    const response = await api.get(`/api/manufacturing/caskets/${id}`)
    if (response.status === 200) return response.data.data
    throw new Error("Failed to fetch casket")
  } catch (error) {
    throw error as AxiosError
  }
}

export const createCasket = async (
  data: CreateCasketRequest
): Promise<Casket> => {
  try {
    const response = await api.post("/api/manufacturing/caskets", data)
    if (response.status === 201) return response.data.data
    throw new Error("Failed to create casket")
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateCasket = async (
  id: number,
  data: UpdateCasketRequest
): Promise<Casket> => {
  try {
    const response = await api.put(`/api/manufacturing/caskets/${id}`, data)
    if (response.status === 200) return response.data.data
    throw new Error("Failed to update casket")
  } catch (error) {
    throw error as AxiosError
  }
}

export const deleteCasket = async (id: number): Promise<void> => {
  try {
    const response = await api.delete(`/api/manufacturing/caskets/${id}`)
    if (response.status === 204) return
    throw new Error("Failed to delete casket")
  } catch (error) {
    throw error as AxiosError
  }
}

// ══════════════════════════════════════════════
// 2. PRODUCTION REQUESTS
// ══════════════════════════════════════════════

export const requestProduction = async (
  casketId: number,
  data: RequestProductionRequest
): Promise<RequestProductionResponse> => {
  try {
    const response = await api.post(
      `/api/manufacturing/caskets/${casketId}/request-production`,
      data
    )
    if (response.status === 201) return response.data
    throw new Error("Failed to request production")
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchProductionHistory = async (
  casketId: number
): Promise<CasketRequest[]> => {
  try {
    const response = await api.get(
      `/api/manufacturing/caskets/${casketId}/production-history`
    )
    if (response.status === 200) return response.data.data
    throw new Error("Failed to fetch production history")
  } catch (error) {
    throw error as AxiosError
  }
}

// ══════════════════════════════════════════════
// 3. JOB ORDERS
// ══════════════════════════════════════════════

export const fetchJobOrders = async (): Promise<CasketRequest[]> => {
  try {
    const response = await api.get("/api/manufacturing/job-orders")
    if (response.status === 200) return response.data.data
    throw new Error("Failed to fetch job orders")
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchJobOrder = async (id: number): Promise<CasketRequest> => {
  try {
    const response = await api.get(`/api/manufacturing/job-orders/${id}`)
    if (response.status === 200) return response.data.data
    throw new Error("Failed to fetch job order")
  } catch (error) {
    throw error as AxiosError
  }
}

export const createJobOrder = async (
  data: CreateJobOrderRequest
): Promise<CasketRequest> => {
  try {
    const response = await api.post("/api/manufacturing/job-orders", data)
    if (response.status === 201) return response.data.data
    throw new Error("Failed to create job order")
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateJobOrder = async (
  id: number,
  data: UpdateJobOrderRequest
): Promise<CasketRequest> => {
  try {
    const response = await api.put(`/api/manufacturing/job-orders/${id}`, data)
    if (response.status === 200) return response.data.data
    throw new Error("Failed to update job order")
  } catch (error) {
    throw error as AxiosError
  }
}

export const deleteJobOrder = async (id: number): Promise<void> => {
  try {
    const response = await api.delete(`/api/manufacturing/job-orders/${id}`)
    if (response.status === 204) return
    throw new Error("Failed to delete job order")
  } catch (error) {
    throw error as AxiosError
  }
}

export const bulkDeleteJobOrders = async (
  ids: number[]
): Promise<BulkDeleteResponse> => {
  try {
    const response = await api.post(
      "/api/manufacturing/job-orders/bulk-delete",
      { ids }
    )
    if (response.status === 200) return response.data
    throw new Error("Failed to bulk delete job orders")
  } catch (error) {
    throw error as AxiosError
  }
}

// ══════════════════════════════════════════════
// 4. CARPENTER BUILDS
// ══════════════════════════════════════════════

export const carpenterBuild = async (
  data: CreateJobOrderRequest
): Promise<CasketRequest> => {
  try {
    const response = await api.post("/api/manufacturing/carpenter/build", data)
    if (response.status === 201) return response.data.data
    throw new Error("Failed to build casket")
  } catch (error) {
    throw error as AxiosError
  }
}

// ══════════════════════════════════════════════
// 5. WORKER DASHBOARDS  (with date range)
// ══════════════════════════════════════════════

export const fetchCarpenterDashboard = async (
  params?: DateRangeParams
): Promise<CasketRequest[]> => {
  try {
    const response = await api.get(
      `/api/manufacturing/dashboard/carpenter${dateQuery(params)}`
    )
    if (response.status === 200) return response.data.data ?? []
    throw new Error("Failed to fetch carpenter dashboard")
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPainterDashboard = async (
  params?: DateRangeParams
): Promise<CasketRequest[]> => {
  try {
    const response = await api.get(
      `/api/manufacturing/dashboard/painter${dateQuery(params)}`
    )
    if (response.status === 200) return response.data.data ?? []
    throw new Error("Failed to fetch painter dashboard")
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchDesignerDashboard = async (
  params?: DateRangeParams
): Promise<CasketRequest[]> => {
  try {
    const response = await api.get(
      `/api/manufacturing/dashboard/designer${dateQuery(params)}`
    )
    if (response.status === 200) return response.data.data ?? []
    throw new Error("Failed to fetch designer dashboard")
  } catch (error) {
    throw error as AxiosError
  }
}

// ══════════════════════════════════════════════
// 6. ACCEPT JOB (before Mark as Done)
// ══════════════════════════════════════════════

export const acceptCarpentJob = async (
  jobOrderId: number,
  data: CarpentRequest
): Promise<CasketRequest> => {
  try {
    const response = await api.patch(
      `/api/manufacturing/job-orders/${jobOrderId}/accept-carpent`,
      data
    )
    if (response.status === 200) return response.data.data
    throw new Error("Failed to accept carpentry job")
  } catch (error) {
    throw error as AxiosError
  }
}

export const acceptPaintJob = async (
  jobOrderId: number,
  data: PaintRequest
): Promise<CasketRequest> => {
  try {
    const response = await api.patch(
      `/api/manufacturing/job-orders/${jobOrderId}/accept-paint`,
      data
    )
    if (response.status === 200) return response.data.data
    throw new Error("Failed to accept painting job")
  } catch (error) {
    throw error as AxiosError
  }
}

export const acceptDesignJob = async (
  jobOrderId: number,
  data: DesignRequest
): Promise<CasketRequest> => {
  try {
    const response = await api.patch(
      `/api/manufacturing/job-orders/${jobOrderId}/accept-design`,
      data
    )
    if (response.status === 200) return response.data.data
    throw new Error("Failed to accept design job")
  } catch (error) {
    throw error as AxiosError
  }
}

// ══════════════════════════════════════════════
// 7. MARK AS DONE (after Accept)
// ══════════════════════════════════════════════

export const carpentJob = async (
  id: number,
  data: CarpentRequest
): Promise<CasketRequest> => {
  try {
    const response = await api.patch(
      `/api/manufacturing/job-orders/${id}/carpent`,
      data
    )
    if (response.status === 200) return response.data.data
    throw new Error("Failed to mark as carpented")
  } catch (error) {
    throw error as AxiosError
  }
}

export const paintJob = async (
  id: number,
  data: PaintRequest
): Promise<CasketRequest> => {
  try {
    const response = await api.patch(
      `/api/manufacturing/job-orders/${id}/paint`,
      data
    )
    if (response.status === 200) return response.data.data
    throw new Error("Failed to mark as painted")
  } catch (error) {
    throw error as AxiosError
  }
}

export const designJob = async (
  id: number,
  data: DesignRequest
): Promise<CasketRequest> => {
  try {
    const response = await api.patch(
      `/api/manufacturing/job-orders/${id}/design`,
      data
    )
    if (response.status === 200) return response.data.data
    throw new Error("Failed to mark as designed")
  } catch (error) {
    throw error as AxiosError
  }
}

// ══════════════════════════════════════════════
// 8. WORKER HISTORY  (with date range)
// ══════════════════════════════════════════════

export const fetchCarpenterHistory = async (
  params?: DateRangeParams
): Promise<CasketRequest[]> => {
  try {
    const response = await api.get(
      `/api/manufacturing/history/carpenter${dateQuery(params)}`
    )
    if (response.status === 200) return response.data.data ?? []
    throw new Error("Failed to fetch carpenter history")
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPainterHistory = async (
  params?: DateRangeParams
): Promise<CasketRequest[]> => {
  try {
    const response = await api.get(
      `/api/manufacturing/history/painter${dateQuery(params)}`
    )
    if (response.status === 200) return response.data.data ?? []
    throw new Error("Failed to fetch painter history")
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchDesignerHistory = async (
  params?: DateRangeParams
): Promise<CasketRequest[]> => {
  try {
    const response = await api.get(
      `/api/manufacturing/history/designer${dateQuery(params)}`
    )
    if (response.status === 200) return response.data.data ?? []
    throw new Error("Failed to fetch designer history")
  } catch (error) {
    throw error as AxiosError
  }
}

// ══════════════════════════════════════════════
// 9. WORKERS (for dropdowns) — SAFE VERSION
// ══════════════════════════════════════════════

export const fetchWorkersByRole = async (
  role: string
): Promise<WorkerOption[]> => {
  try {
    const response = await api.get(`/api/employees?role=${role}`)

    if (response.status !== 200) {
      throw new Error("Failed to fetch workers")
    }

    // ──────────────────────────────────────────
    // Handle different response shapes safely
    // ──────────────────────────────────────────
    let employees: any = response.data

    // Case 1: Paginated → { data: { data: [...] } }
    if (employees?.data?.data && Array.isArray(employees.data.data)) {
      employees = employees.data.data
    }
    // Case 2: Standard resource collection → { data: [...] }
    else if (employees?.data && Array.isArray(employees.data)) {
      employees = employees.data
    }
    // Case 3: Already an array → [...]
    else if (Array.isArray(employees)) {
      // keep as-is
    }
    // Case 4: Unknown shape → return empty
    else {
      console.warn(
        `[fetchWorkersByRole] Unexpected response for role "${role}":`,
        employees
      )
      return []
    }

    // ──────────────────────────────────────────
    // Map to WorkerOption with safe fallbacks
    // ──────────────────────────────────────────
    return employees.map((emp: any) => ({
      value: emp.id,
      label:
        `${emp.f_name ?? ""} ${emp.l_name ?? ""}`.trim() ||
        emp.email ||
        "Unknown",
    }))
  } catch (error) {
    console.error(`[fetchWorkersByRole] Failed for role "${role}":`, error)
    // Return empty array instead of crashing the loader
    return []
  }
}