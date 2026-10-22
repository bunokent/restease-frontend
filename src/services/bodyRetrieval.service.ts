import type { AxiosError } from "axios"
import { api } from "@/lib/axios"
import type {
    AvailableDeceasedProfile,
    BodyRetrievalRecord,
    BodyRetrievalPagination,
    CreateBodyRetrievalRequest,
    UpdateBodyRetrievalRequest,
    DriverOption,
    DuplicateCheckResult,
} from "@/types/bodyRetrieval.type"

/* ============================================================
 * GET
 * ============================================================ */

export const fetchBodyRetrievals = async (
    params = "",
): Promise<BodyRetrievalPagination> => {
    try {
        const response = await api.get(`/api/body-retrieval${params}`)
        if (response.status === 200) return response.data.data
        throw new Error("Failed to fetch body retrieval records")
    } catch (error) {
        throw error as AxiosError
    }
}

export const fetchBodyRetrieval = async (
    id: string,
): Promise<BodyRetrievalRecord> => {
    try {
        const response = await api.get(`/api/body-retrieval/${id}`)
        if (response.status === 200) return response.data.data
        throw new Error("Failed to fetch body retrieval record")
    } catch (error) {
        throw error as AxiosError
    }
}

/**
 * Retrieval records that can still back a funeral case — the ones already
 * used by a case are left out.
 */
export const fetchAvailableBodyRetrievals = async (
    search = "",
): Promise<BodyRetrievalRecord[]> => {
    try {
        const query = new URLSearchParams()
        if (search) query.set("search", search)

        const response = await api.get(
            `/api/body-retrieval/available?${query.toString()}`,
        )
        if (response.status === 200)
            return response.data.data.body_retrievals ?? []
        throw new Error("Failed to fetch available body retrieval records")
    } catch (error) {
        throw error as AxiosError
    }
}

export const fetchDrivers = async (): Promise<DriverOption[]> => {
    try {
        const response = await api.get("/api/body-retrieval/drivers")
        if (response.status === 200) return response.data.data ?? []
        throw new Error("Failed to fetch drivers")
    } catch (error) {
        throw error as AxiosError
    }
}

/**
 * Deceased profiles that already have a funeral case and still have no
 * body retrieval record — the ones a retrieval can be linked to.
 */
export const fetchAvailableProfiles = async (
    search = "",
): Promise<AvailableDeceasedProfile[]> => {
    try {
        const query = new URLSearchParams()
        if (search.trim()) query.set("search", search.trim())
        const suffix = query.toString() ? `?${query.toString()}` : ""

        const response = await api.get(
            `/api/body-retrieval/available-profiles${suffix}`,
        )
        if (response.status === 200) return response.data.data ?? []
        throw new Error("Failed to fetch available deceased profiles")
    } catch (error) {
        throw error as AxiosError
    }
}

export const checkDuplicate = async (params: {
    f_name?: string
    l_name?: string
    arrived_at?: string | null
}): Promise<DuplicateCheckResult> => {
    try {
        const query = new URLSearchParams()
        if (params.f_name) query.set("f_name", params.f_name)
        if (params.l_name) query.set("l_name", params.l_name)
        if (params.arrived_at) query.set("arrived_at", params.arrived_at)

        const response = await api.get(
            `/api/body-retrieval/check-duplicate?${query.toString()}`,
        )
        if (response.status === 200) return response.data.data
        throw new Error("Failed to check duplicate")
    } catch (error) {
        throw error as AxiosError
    }
}

/* ============================================================
 * POST / PATCH
 * ============================================================ */

export const createBodyRetrieval = async (
    payload: CreateBodyRetrievalRequest,
): Promise<{ data: BodyRetrievalRecord; message: string }> => {
    try {
        const form = new FormData()

        const append = (key: string, value: unknown) => {
            if (value === undefined || value === null || value === "") return
            form.append(key, String(value))
        }

        // Link to an existing profile (skips profile creation server-side)
        append("deceased_profile_id", payload.deceased_profile_id)

        // Deceased profile
        append("f_name", payload.f_name)
        append("l_name", payload.l_name)
        append("m_name", payload.m_name)
        append("sex", payload.sex)
        append("dob", payload.dob)
        append("place_of_death", payload.place_of_death)
        append("civil_status", payload.civil_status)
        append("religion", payload.religion)
        append("nationality", payload.nationality)
        append("occupation", payload.occupation)
        append("name_of_father", payload.name_of_father)
        append("mother_maid_name", payload.mother_maid_name)
        append("informant_name", payload.informant_name)
        append("relationship", payload.relationship)
        append("phone_number", payload.phone_number)

        // Retrieval
        append("hospital_or_morgue", payload.hospital_or_morgue)
        append("driver_id", payload.driver_id)
        append("retrieved_at", payload.retrieved_at)
        append("arrived_at", payload.arrived_at)
        append("notes", payload.notes)

        if (payload.death_certificate_received) {
            form.append("death_certificate_received", "1")
        }
        if (payload.death_certificate) {
            form.append("death_certificate", payload.death_certificate)
        }

        const response = await api.post("/api/body-retrieval", form, {
            headers: { "Content-Type": "multipart/form-data" },
        })
        return response.data
    } catch (error) {
        throw error as AxiosError
    }
}

export const markCertificateReceived = async (
    id: string,
): Promise<{ data: BodyRetrievalRecord; message: string }> => {
    try {
        const response = await api.patch(`/api/body-retrieval/${id}/certificate`)
        return response.data
    } catch (error) {
        throw error as AxiosError
    }
}

/**
 * Attach (or replace) the death certificate after the record exists.
 */
export const uploadCertificate = async (
    id: string,
    file: File,
): Promise<{ data: BodyRetrievalRecord; message: string }> => {
    try {
        const form = new FormData()
        form.append("death_certificate", file)

        const response = await api.post(
            `/api/body-retrieval/${id}/certificate`,
            form,
            { headers: { "Content-Type": "multipart/form-data" } },
        )
        return response.data
    } catch (error) {
        throw error as AxiosError
    }
}

export const updateBodyRetrieval = async (
    id: string,
    payload: UpdateBodyRetrievalRequest,
): Promise<{ data: BodyRetrievalRecord; message: string }> => {
    try {
        const response = await api.patch(`/api/body-retrieval/${id}`, payload)
        return response.data
    } catch (error) {
        throw error as AxiosError
    }
}

/**
 * The certificate lives on the private disk behind an authenticated route,
 * so it is fetched as a blob rather than linked directly.
 */
export const downloadCertificate = async (id: string): Promise<Blob> => {
    try {
        const response = await api.get(`/api/body-retrieval/${id}/certificate`, {
            responseType: "blob",
        })
        return response.data
    } catch (error) {
        throw error as AxiosError
    }
}
