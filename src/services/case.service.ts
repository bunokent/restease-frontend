import type { AxiosError } from "axios"
import { api } from "@/lib/axios"
import type {
  FuneralCase,
  CreateFuneralCaseRequest,
  ApproveFuneralCasePayload,
  UpdateCaseCasketPayload,
  FuneralCaseEquipmentDispatch,
  FixedItemDetail,
  DispatchEquipmentPayload,
  DelivererOption,
  ReviewEquipmentPayload,
  ReturnEquipmentPayload,
  UpdateDeceasedProfilePayload,
  UpdateInternmentPayload,
  WakeSchedulePagination,
  DamageLossPagination,
  DispatchChangePagination,
  IntermentAssignment,
  AssignIntermentPayload,
  CompleteIntermentPayload,
  FailIntermentPayload,
  RefuseIntermentPayload,
  ReassignIntermentPayload,
  Vehicle,
  VehicleListResponse,
  VehicleResponse,
  CreateVehiclePayload,
  UpdateVehiclePayload,
  VehicleStatus,
} from "@/types/case.type"
import type {
  AdditionalExpense,
  CreateAdditionalExpenseRequest,
  UpdateAdditionalExpenseRequest,
} from "@/types/case.type"

/**
 *  =============== GET =======================
 */

export const fetchCases = async (params: string) => {
  try {
    const response = await api.get(`/api/case${params}`)

    if (response.status === 200) {
      return response.data.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/** Fetch pending equipment dispatch requests for a case (property custodian queue). */
export const fetchPendingEquipmentRequests = async (
  caseId: string
): Promise<FuneralCaseEquipmentDispatch[]> => {
  try {
    const response = await api.get(`/api/case/${caseId}/equipment/pending`)
    return response.data.data.dispatches
  } catch (error) {
    throw error as AxiosError
  }
}

/** Fetch all pending equipment dispatch requests grouped by case (custodian queue). */
export const fetchAllPendingEquipmentRequests = async (): Promise<{
  cases: Array<{
    funeral_case_id: string
    case_number: string | null
    deceased_name: string | null
    created_at: string | null
    dispatches: FuneralCaseEquipmentDispatch[]
  }>
}> => {
  try {
    const response = await api.get(`/api/case/equipment/pending/all`)
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/** Review all pending dispatch requests for a case — approve or request changes. */
export const reviewPendingCaseRequests = async (
  caseId: string,
  payload: ReviewEquipmentPayload
): Promise<{
  funeral_case_id: string
  case_number: string | null
  action: string
  reviewed_dispatches: number
}> => {
  try {
    const response = await api.post(`/api/case/${caseId}/equipment/pending/review`,
      payload
    )
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchCaseById = async (id: string): Promise<FuneralCase> => {
  const { data } = await api.get(`api/case/get/${id}`)
  return data.data ?? data
}

/**
 *  =============== POST =======================
 */

// Existing client path: POST /api/case/store/${clientId}
export const createFuneralCase = async (
  clientId: string,
  payload: CreateFuneralCaseRequest
): Promise<{
  data: FuneralCase
  message: string
} | null> => {
  try {
    const response = await api.post(`/api/case/store/${clientId}`, payload)

    if (response.status === 201) {
      return response.data
    }

    return null
  } catch (error) {
    throw error as AxiosError
  }
}

// Inline client path: POST /api/case/store/new-client (no client bound)
export const createFuneralCaseWithNewClient = async (
  payload: CreateFuneralCaseRequest
) => {
  const { data } = await api.post(`/api/case/store/new-client`, payload)
  return data
}

export const approveFuneralCase = async (
  caseId: string,
  payload: ApproveFuneralCasePayload
): Promise<{ data: FuneralCase; message: string } | null> => {
  try {
    const response = await api.post(`/api/case/${caseId}/approve`, payload)
    return response.status === 200 || response.status === 201
      ? response.data
      : null
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * PUT /api/case/{caseId}/casket — replace the casket linked to a pending
 * case whose current casket is out of stock. Admin only; returns the
 * refreshed case.
 */
export const updateCaseCasket = async (
  caseId: string,
  payload: UpdateCaseCasketPayload
): Promise<FuneralCase> => {
  try {
    const response = await api.put(`/api/case/${caseId}/casket`, payload)
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 *  =============== WAKE SCHEDULE =======================
 */

export const fetchWakeSchedule = async (
  params: string
): Promise<WakeSchedulePagination> => {
  try {
    const response = await api.get(`/api/case/schedule-board${params}`)

    if (response.status === 200) {
      return response.data.data
    }

    throw new Error("Unexpected response")
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchWakeScheduleHistory = async (
  params: string
): Promise<WakeSchedulePagination> => {
  try {
    const response = await api.get(`/api/case/schedule-board/history${params}`)

    if (response.status === 200) {
      return response.data.data
    }

    throw new Error("Unexpected response")
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchFuneralCase = async (
  caseId: string
): Promise<FuneralCase> => {
  try {
    const response = await api.get(`/api/case/get/${caseId}`)
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 *  =============== WAKE SCHEDULE EDITS (admin only) =======================
 */

/** PUT /api/case/{id}/deceased-profile — returns the refreshed case. */
export const updateDeceasedProfile = async (
  caseId: string,
  payload: UpdateDeceasedProfilePayload
): Promise<FuneralCase> => {
  try {
    const response = await api.put(
      `/api/case/${caseId}/deceased-profile`,
      payload
    )
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/** PUT /api/case/{id}/interment — returns the refreshed case. */
export const updateInternment = async (
  caseId: string,
  payload: UpdateInternmentPayload
): Promise<FuneralCase> => {
  try {
    const response = await api.put(`/api/case/${caseId}/interment`, payload)
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 *  =============== WAKE EQUIPMENT =======================
 */

export const fetchFixedItems = async (): Promise<FixedItemDetail[]> => {
  try {
    const response = await api.get(`/api/case/equipment/fixed-items`)
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchDeliverers = async (): Promise<DelivererOption[]> => {
  try {
    const response = await api.get(`/api/case/equipment/deliverers`)
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchFuneralCaseEquipment = async (
  caseId: string
): Promise<FuneralCaseEquipmentDispatch[]> => {
  try {
    const response = await api.get(`/api/case/${caseId}/equipment`)
    return response.data.data.dispatches
  } catch (error) {
    throw error as AxiosError
  }
}

export const dispatchEquipment = async (
  caseId: string,
  payload: DispatchEquipmentPayload
): Promise<FuneralCaseEquipmentDispatch[]> => {
  try {
    const response = await api.post(
      `/api/case/${caseId}/equipment/dispatch`,
      payload
    )
    return response.data.data.dispatches
  } catch (error) {
    throw error as AxiosError
  }
}

export const returnEquipment = async (
  caseId: string,
  payload: ReturnEquipmentPayload
): Promise<FuneralCaseEquipmentDispatch[]> => {
  try {
    const response = await api.post(
      `/api/case/${caseId}/equipment/return`,
      payload
    )
    return response.data.data.dispatches
  } catch (error) {
    throw error as AxiosError
  }
}

/** Admin-only report of every damaged / lost unit recorded on returns. */
export const fetchDamageLossReport = async (
  params = ""
): Promise<DamageLossPagination> => {
  try {
    const response = await api.get(`/api/case/equipment/damage-loss${params}`)
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/** Admin-only report of dispatch requests whose quantities were changed. */
export const fetchDispatchChanges = async (
  params = ""
): Promise<DispatchChangePagination> => {
  try {
    const response = await api.get(`/api/case/equipment/dispatch-changes${params}`)
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 *  =============== INTERMENT ASSIGNMENT — REFERENCE DATA =======================
 */

/**
 * GET /api/case/drivers — eligible drivers (Driver role, active).
 */
export const fetchDrivers = async () => {
  try {
    const response = await api.get(`/api/case/drivers`)
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * GET /api/case/vehicles — available vehicles.
 */
export const fetchVehicles = async () => {
  try {
    const response = await api.get(`/api/case/vehicles`)
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 *  =============== VEHICLE MANAGEMENT =======================
 */

/**
 * GET /api/vehicles — list all vehicles.
 */
export const fetchAllVehicles = async (): Promise<Vehicle[]> => {
  try {
    const response = await api.get<VehicleListResponse>("/api/vehicles")
    const vehicles = response.data?.data?.vehicles
    if (vehicles === undefined) {
      throw new Error("Unexpected API response format: missing vehicles data")
    }
    return vehicles
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * POST /api/vehicles — create a vehicle.
 */
export const createVehicle = async (
  payload: CreateVehiclePayload
): Promise<Vehicle> => {
  try {
    const response = await api.post<VehicleResponse>("/api/vehicles", payload)
    return response.data.data.vehicle
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * GET /api/vehicles/{id} — get a single vehicle.
 */
export const fetchVehicleById = async (
  id: string | number
): Promise<Vehicle> => {
  try {
    const response = await api.get<VehicleResponse>(`/api/vehicles/${id}`)
    return response.data.data.vehicle
  } catch (error) {
    throw error as AxiosError
  }
}

//  *  =============== ADDITIONAL EXPENSES =======================
//  */

export const fetchAdditionalExpenses = async (
  caseId: string
): Promise<AdditionalExpense[]> => {
  try {
    const response = await api.get(`/api/case/${caseId}/additional-expenses`)
    return response.data.data.additional_expenses
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * PUT /api/vehicles/{id} — update a vehicle.
 */
export const updateVehicle = async (
  id: string | number,
  payload: UpdateVehiclePayload
): Promise<Vehicle> => {
  try {
    const response = await api.put<VehicleResponse>(
      `/api/vehicles/${id}`,
      payload
    )
    return response.data.data.vehicle
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * PATCH /api/vehicles/{id}/status — update vehicle status only.
 */
export const updateVehicleStatus = async (
  id: string | number,
  status: VehicleStatus
): Promise<Vehicle> => {
  try {
    const response = await api.patch<VehicleResponse>(
      `/api/vehicles/${id}/status`,
      { status }
    )
    return response.data.data.vehicle
  } catch (error) {
    throw error as AxiosError
  }
}

export const createAdditionalExpense = async (
  caseId: string,
  payload: CreateAdditionalExpenseRequest
): Promise<AdditionalExpense> => {
  try {
    const response = await api.post(
      `/api/case/${caseId}/additional-expenses`,
      payload
    )
    return response.data.data.additional_expense
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateAdditionalExpense = async (
  caseId: string,
  expenseId: string,
  payload: UpdateAdditionalExpenseRequest
): Promise<AdditionalExpense> => {
  try {
    const response = await api.patch(
      `/api/case/${caseId}/additional-expenses/${expenseId}`,
      payload
    )
    return response.data.data.additional_expense
  } catch (error) {
    throw error as AxiosError
  }
}

export const deleteAdditionalExpense = async (
  caseId: string,
  expenseId: string
): Promise<void> => {
  try {
    await api.delete(`/api/case/${caseId}/additional-expenses/${expenseId}`)
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 *  =============== INTERMENT ASSIGNMENT =======================
 */

/**
 * PUT /api/case/{caseId}/interment-assignment — assign driver + vehicle.
 * Admin + frontdesk only. Returns the created assignment.
 */
export const assignInterment = async (
  caseId: string,
  payload: AssignIntermentPayload
): Promise<IntermentAssignment> => {
  try {
    const response = await api.put(
      `/api/case/${caseId}/interment-assignment`,
      payload
    )
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * GET /driver/interment-assignments — driver's active/history assignments.
 * scope: "active" | "history"
 */
export const fetchDriverAssignments = async (
  scope: "active" | "history" = "active"
): Promise<IntermentAssignment[]> => {
  try {
    const response = await api.get(`/api/driver/interment-assignments`, {
      params: { scope },
    })
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * POST /driver/interment-assignments/{id}/pick-up — assigned → picked_up.
 */
export const pickUpInterment = async (
  id: string
): Promise<IntermentAssignment> => {
  try {
    const response = await api.post(
      `/api/driver/interment-assignments/${id}/pick-up`
    )
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * POST /driver/interment-assignments/{id}/start-transit — picked_up → in_transit.
 */
export const startTransitInterment = async (
  id: string
): Promise<IntermentAssignment> => {
  try {
    const response = await api.post(
      `/api/driver/interment-assignments/${id}/start-transit`
    )
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * POST /driver/interment-assignments/{id}/complete — in_transit → completed.
 * Optionally uploads a completion photo.
 */
export const completeInterment = async (
  id: string,
  payload: CompleteIntermentPayload
): Promise<IntermentAssignment> => {
  try {
    const formData = new FormData()
    if (payload.completion_notes) {
      formData.append("completion_notes", payload.completion_notes)
    }
    if (payload.completion_photo) {
      formData.append("completion_photo", payload.completion_photo)
    }

    const response = await api.post(
      `/api/driver/interment-assignments/${id}/complete`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    )
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * POST /driver/interment-assignments/{id}/fail — active → failed.
 */
export const failInterment = async (
  id: string,
  payload: FailIntermentPayload
): Promise<IntermentAssignment> => {
  try {
    const response = await api.post(
      `/api/driver/interment-assignments/${id}/fail`,
      payload
    )
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * POST /driver/interment-assignments/{id}/refuse — assigned → refused.
 */
export const refuseInterment = async (
  id: string,
  payload: RefuseIntermentPayload
): Promise<IntermentAssignment> => {
  try {
    const response = await api.post(
      `/api/driver/interment-assignments/${id}/refuse`,
      payload
    )
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * POST /driver/interment-assignments/{id}/reassign — request re-assignment.
 */
export const reassignInterment = async (
  id: string,
  payload: ReassignIntermentPayload
): Promise<IntermentAssignment> => {
  try {
    const response = await api.post(
      `/api/driver/interment-assignments/${id}/reassign`,
      payload
    )
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 *  =============== SYSTEM SETTINGS =======================
 */

export interface SystemSetting {
  key: string
  value: string | null
}

/**
 * GET /api/system-settings/{key} — fetch a system setting value.
 */
export const getSystemSetting = async (
  key: string
): Promise<SystemSetting> => {
  try {
    const response = await api.get<{ data: SystemSetting }>(
      `/api/system-settings/${key}`
    )
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * PATCH /api/system-settings/{key} — update a system setting value.
 */
export const updateSystemSetting = async (
  key: string,
  value: string
): Promise<SystemSetting> => {
  try {
    const response = await api.patch<{ data: SystemSetting }>(
      `/api/system-settings/${key}`,
      { value }
    )
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}
