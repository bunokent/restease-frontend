import { api } from "@/lib/axios"
import type { AxiosError } from "axios"
import type {
    ApplicantType,
    ApprovePreRegistrationRequest,
    CancelPreOrderRequest,
    CreatePreRegistrationRequest,
    PreOrderRequest,
    PreRegistration,
    PreRegistrationListResponse,
    PreRegistrationResponse,
    RejectPreRegistrationRequest,
} from "@/types/pre-registration.type"

const submit = async (url: string, payload: unknown): Promise<PreRegistration> => {
    try {
        const response = await api.post<PreRegistrationResponse>(url, payload)
        return response.data.data.pre_registration
    } catch (error) {
        throw error as AxiosError
    }
}

/** Public visitor submission. */
export const submitVisitorPreRegistration = (data: CreatePreRegistrationRequest) =>
    submit("/api/pre-registrations", data)

/** Authenticated client pre-order. */
export const submitClientPreOrder = (data: PreOrderRequest) =>
    submit("/api/pre-registrations/pre-order", data)

export const fetchMyPreRegistrations = async (): Promise<PreRegistration[]> => {
    try {
        const response = await api.get<PreRegistrationListResponse>("/api/pre-registrations/mine")
        return response.data.data.pre_registrations
    } catch (error) {
        throw error as AxiosError
    }
}

/** Authenticated client: cancel a pending pre-order with a reason. */
export const cancelClientPreOrder = async (
    id: string,
    data: CancelPreOrderRequest
): Promise<PreRegistration> =>
    submit(`/api/pre-registrations/${id}/cancel`, data)

/** Admin/frontdesk review queue. Omit applicantType for the combined queue. */
export const fetchPreRegistrations = async (
    status: string = "pending",
    applicantType?: ApplicantType
): Promise<PreRegistrationListResponse["data"]> => {
    try {
        const params: Record<string, string> = { status }
        if (applicantType) params.applicant_type = applicantType

        const response = await api.get<PreRegistrationListResponse>("/api/pre-registrations", {
            params,
        })
        return response.data.data
    } catch (error) {
        throw error as AxiosError
    }
}

export const fetchPreRegistration = async (id: string): Promise<PreRegistration> => {
    try {
        const response = await api.get<PreRegistrationResponse>(`/api/pre-registrations/${id}`)
        return response.data.data.pre_registration
    } catch (error) {
        throw error as AxiosError
    }
}

export const approvePreRegistration = async (
    id: string,
    data: ApprovePreRegistrationRequest = {}
): Promise<PreRegistration> => submit(`/api/pre-registrations/${id}/approve`, data)

export const rejectPreRegistration = async (
    id: string,
    data: RejectPreRegistrationRequest
): Promise<PreRegistration> => submit(`/api/pre-registrations/${id}/reject`, data)
