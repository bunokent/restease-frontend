import type { DeceasedProfile } from "@/types/case.type"
import type { Pagination } from "@/types/shared.types"

/* ============================================================
 * ENTITY
 * ============================================================ */

export interface BodyRetrievalDriverRef {
    id: string
    f_name: string
    l_name: string
    contact_number: string | null
}

export interface BodyRetrievalEmployeeRef {
    id: string
    f_name: string
    l_name: string
    m_name?: string | null
}

export interface BodyRetrievalCaseRef {
    id: string
    case_number: string
    status: string
}

export interface BodyRetrievalRecord {
    id: string
    deceased_profile_id: string
    hospital_or_morgue: string | null
    driver_id: string | null
    retrieved_at: string | null
    arrived_at: string | null
    death_certificate_received: boolean
    death_certificate_received_at: string | null
    has_certificate: boolean
    created_by: string | null
    notes: string | null
    created_at: string
    updated_at: string | null
    /** True once the record has been used to file a funeral case. */
    has_case?: boolean

    // relationships (only present when loaded)
    deceased_profile?: DeceasedProfile
    driver?: BodyRetrievalDriverRef | null
    created_by_employee?: BodyRetrievalEmployeeRef | null
    funeral_case?: BodyRetrievalCaseRef | null
}

/* ============================================================
 * FORM OPTIONS
 * ============================================================ */

export interface DriverOption {
    id: string
    name: string
    contact_number: string | null
}

/* ============================================================
 * REQUESTS
 * ============================================================ */

export type DeceasedSex = "male" | "female"
export type DeceasedCivilStatus =
    | "single"
    | "married"
    | "widow"
    | "separated"

export interface CreateBodyRetrievalRequest {
    // Deceased profile
    f_name: string
    l_name: string
    m_name?: string | null
    sex: DeceasedSex
    dob?: string | null
    place_of_death?: string | null
    civil_status?: DeceasedCivilStatus | null
    religion?: string | null
    nationality?: string | null
    occupation?: string | null
    name_of_father?: string | null
    mother_maid_name?: string | null
    informant_name?: string | null
    relationship?: string | null
    phone_number?: string | null

    // Retrieval details
    hospital_or_morgue?: string | null
    driver_id?: string | null
    retrieved_at?: string | null
    arrived_at?: string | null

    // Death certificate
    death_certificate?: File | null
    death_certificate_received?: boolean

    notes?: string | null
}

/**
 * Editing an existing record — same as create minus the certificate file
 * (certificate files are managed from the record's certificate section).
 */
export type UpdateBodyRetrievalRequest = Omit<
    CreateBodyRetrievalRequest,
    "death_certificate"
>

/* ============================================================
 * RESPONSES
 * ============================================================ */

export interface BodyRetrievalStats {
    total: number
}

export interface BodyRetrievalPagination extends Pagination {
    data: BodyRetrievalRecord[]
    stats?: BodyRetrievalStats
}

export interface DuplicateCheckResult {
    duplicate: boolean
    matches: BodyRetrievalRecord[]
}
