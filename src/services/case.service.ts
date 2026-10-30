import type { AxiosError } from "axios";
import { api } from "@/lib/axios";
import type {
    FuneralCase,
    CreateFuneralCaseRequest,
    ApproveFuneralCasePayload,
    FuneralCaseEquipmentDispatch,
    FixedItemDetail,
    DispatchEquipmentPayload,
    ReturnEquipmentPayload,
    UpdateDeceasedProfilePayload,
    UpdateInternmentPayload,
    WakeSchedulePagination,
    DamageLossPagination,
} from "@/types/case.type";
import type {
    AdditionalExpense,
    CreateAdditionalExpenseRequest,
    UpdateAdditionalExpenseRequest,
} from "@/types/case.type";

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
    payload: CreateFuneralCaseRequest,
): Promise<{
    data: FuneralCase
    message: string 
} | null > => {
    try {
        const response = await api.post(`/api/case/store/${clientId}`, payload,);

        if (response.status === 201) {
            return response.data;
        }

        return null
    } catch (error) {
        throw error as AxiosError;
    }
};

// Inline client path: POST /api/case/store/new-client (no client bound)
export const createFuneralCaseWithNewClient = async (
    payload: CreateFuneralCaseRequest,
) => {
    const { data } = await api.post(`/api/case/store/new-client`, payload)
    return data
}

export const approveFuneralCase = async (
    caseId: string,
    payload: ApproveFuneralCasePayload,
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
 *  =============== WAKE SCHEDULE =======================
 */

export const fetchWakeSchedule = async (
    params: string,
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

export const fetchFuneralCase = async (
    caseId: string,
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
    payload: UpdateDeceasedProfilePayload,
): Promise<FuneralCase> => {
    try {
        const response = await api.put(
            `/api/case/${caseId}/deceased-profile`,
            payload,
        )
        return response.data.data
    } catch (error) {
        throw error as AxiosError
    }
}

/** PUT /api/case/{id}/internment — returns the refreshed case. */
export const updateInternment = async (
    caseId: string,
    payload: UpdateInternmentPayload,
): Promise<FuneralCase> => {
    try {
        const response = await api.put(
            `/api/case/${caseId}/internment`,
            payload,
        )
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

export const fetchFuneralCaseEquipment = async (
    caseId: string,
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
    payload: DispatchEquipmentPayload,
): Promise<FuneralCaseEquipmentDispatch[]> => {
    try {
        const response = await api.post(
            `/api/case/${caseId}/equipment/dispatch`,
            payload,
        )
        return response.data.data.dispatches
    } catch (error) {
        throw error as AxiosError
    }
}

export const returnEquipment = async (
    caseId: string,
    payload: ReturnEquipmentPayload,
): Promise<FuneralCaseEquipmentDispatch[]> => {
    try {
        const response = await api.post(
            `/api/case/${caseId}/equipment/return`,
            payload,
        )
        return response.data.data.dispatches
    } catch (error) {
        throw error as AxiosError
    }
}

/** Admin-only report of every damaged / lost unit recorded on returns. */
export const fetchDamageLossReport = async (
    params = "",
): Promise<DamageLossPagination> => {
    try {
        const response = await api.get(`/api/case/equipment/damage-loss${params}`)
        return response.data.data
    } catch (error) {
        throw error as AxiosError
    }
}

/**
 *  =============== ADDITIONAL EXPENSES =======================
 */

export const fetchAdditionalExpenses = async (
    caseId: string,
): Promise<AdditionalExpense[]> => {
    try {
        const response = await api.get(`/api/case/${caseId}/additional-expenses`)
        return response.data.data.additional_expenses
    } catch (error) {
        throw error as AxiosError
    }
}

export const createAdditionalExpense = async (
    caseId: string,
    payload: CreateAdditionalExpenseRequest,
): Promise<AdditionalExpense> => {
    try {
        const response = await api.post(
            `/api/case/${caseId}/additional-expenses`,
            payload,
        )
        return response.data.data.additional_expense
    } catch (error) {
        throw error as AxiosError
    }
}

export const updateAdditionalExpense = async (
    caseId: string,
    expenseId: string,
    payload: UpdateAdditionalExpenseRequest,
): Promise<AdditionalExpense> => {
    try {
        const response = await api.patch(
            `/api/case/${caseId}/additional-expenses/${expenseId}`,
            payload,
        )
        return response.data.data.additional_expense
    } catch (error) {
        throw error as AxiosError
    }
}

export const deleteAdditionalExpense = async (
    caseId: string,
    expenseId: string,
): Promise<void> => {
    try {
        await api.delete(`/api/case/${caseId}/additional-expenses/${expenseId}`)
    } catch (error) {
        throw error as AxiosError
    }
}