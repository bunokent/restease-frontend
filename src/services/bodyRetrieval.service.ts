import type { AxiosError } from "axios"
import { api } from "@/lib/axios"
import type {
    AvailableDeceasedProfile,
    BodyRetrievalRecord,
    BodyRetrievalPagination,
    CreateBodyRetrievalRequest,
    EmbalmerOption,
    UpdateBodyRetrievalRequest,
    DriverOption,
    DuplicateCheckResult,
} from "@/types/bodyRetrieval.type"
import type { DeceasedProfile } from "@/types/case.type"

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
 * Retrieval records that can still back a funeral case. Records already
 * used by a case — or whose deceased is already linked to a client — are
 * left out.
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

export const fetchEmbalmers = async (): Promise<EmbalmerOption[]> => {
    try {
        const response = await api.get("/api/body-retrieval/embalmers")
        if (response.status === 200) return response.data.data ?? []
        throw new Error("Failed to fetch embalmers")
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

        // Embalmer assigned to the deceased profile
        append("embalmer_id", payload.embalmer_id)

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

/* ============================================================
 * EMBALMER ASSIGNMENT
 * ============================================================ */

/**
 * Assign (or re-assign) an embalmer to a deceased profile. Blocked when
 * embalming is already completed.
 */
export const assignEmbalmer = async (
    id: string,
    embalmerId: string | null
): Promise<{ data: unknown; message: string }> => {
    try {
        const response = await api.patch(`/api/deceased-profiles/${id}/embalmer`, {
            embalmer_id: embalmerId,
        })
        return response.data
    } catch (error) {
        throw error as AxiosError
    }
}

/**
 * Deceased profiles assigned to the authenticated embalmer.
 */
export const fetchEmbalmerDeceasedProfiles = async (
    params = ""
): Promise<{
    data: DeceasedProfile[]
    stats?: Record<string, unknown>
}> => {
    try {
        const response = await api.get(`/api/embalmer/deceased-profiles${params}`)
        if (response.status === 200) return response.data.data
        throw new Error("Failed to fetch assigned deceased profiles")
    } catch (error) {
        throw error as AxiosError
    }
}

/**
 * All deceased profiles with their current embalmer assignment — for the
 * admin embalmer-assignment page. Admin and frontdesk can assign or
 * re-assign an embalmer to any profile.
 */
export const fetchDeceasedProfilesForAssignment = async (
    params?: {
        page?: number
        per_page?: number
        search?: string
        status?: string
        embalmer_id?: string
        sort?: string
        direction?: string
    }
): Promise<{
    data: DeceasedProfile[]
    stats?: Record<string, unknown>
    pagination?: {
        current_page: number
        last_page: number
        per_page: number
        total: number
        from: number | null
        to: number | null
    }
}> => {
    try {
        const query = new URLSearchParams()
        if (params?.page) query.set("page", String(params.page))
        if (params?.per_page) query.set("per_page", String(params.per_page))
        if (params?.search) query.set("search", params.search)
        if (params?.status) query.set("status", params.status)
        if (params?.embalmer_id) query.set("embalmer_id", params.embalmer_id)
        if (params?.sort) query.set("sort", params.sort)
        if (params?.direction) query.set("direction", params.direction)

        const response = await api.get(`/api/deceased-profiles?${query.toString()}`)
        if (response.status === 200) {
            const data = response.data.data
            return {
                data: data.data ?? data,
                stats: data.stats,
                pagination: {
                    current_page: data.current_page ?? 1,
                    last_page: data.last_page ?? 1,
                    per_page: data.per_page ?? params?.per_page ?? 10,
                    total: data.total ?? data.data?.length ?? 0,
                    from: data.from ?? null,
                    to: data.to ?? null,
                },
            }
        }
        throw new Error("Failed to fetch deceased profiles for assignment")
    } catch (error) {
        throw error as AxiosError
    }
}

/**
 * Mark embalming as completed for an assigned deceased profile.
 */
export const completeEmbalming = async (
    id: string
): Promise<{ data: unknown; message: string }> => {
    try {
        const response = await api.patch(
            `/api/embalmer/deceased-profiles/${id}/complete`
        )
        return response.data
    } catch (error) {
        throw error as AxiosError
    }
}
