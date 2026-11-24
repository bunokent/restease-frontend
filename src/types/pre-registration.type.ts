import type {
    ApiResponse,
    Client,
    ClientPackage,
    PaymentFrequency,
    ServicePackage,
} from "./plan.type"

export type { PaymentFrequency }

export type PreRegistrationStatus = "pending" | "approved" | "rejected" | "cancelled"
export type ApplicantType = "visitor" | "client"

export interface PreRegistrationBeneficiary {
    name: string
    beneficiary_birthdate: string
    beneficiary_relationship: string
}

/** Mirrors PreRegistrationResource. */
export interface PreRegistration {
    id: string
    applicant_type: ApplicantType
    applicant_name: string | null
    client_id: string | null
    service_package_id: number
    payment_frequency: PaymentFrequency
    installment_term: number | null
    status: PreRegistrationStatus
    remarks: string | null
    rejection_reason: string | null
    cancellation_reason: string | null
    reviewed_at: string | null
    cancelled_at: string | null
    created_at: string

    // Visitor details (null for client pre-orders)
    f_name: string | null
    l_name: string | null
    m_name: string | null
    sex: "male" | "female" | null
    dob: string | null
    address: string | null
    contact_number: string | null
    email: string | null
    civil_status: "single" | "married" | "widowed" | null
    beneficiary?: PreRegistrationBeneficiary | null

    service_package?: ServicePackage
    client?: Client
    client_package?: ClientPackage
    /** Invoice recorded when this request was approved. */
    initial_payment?: PreRegistrationPayment | null
}

export interface PreOrderRequest {
    service_package_id: number
    payment_frequency: PaymentFrequency
    installment_term: number | null
}

export interface CreatePreRegistrationRequest extends PreOrderRequest {
    f_name: string
    l_name: string
    m_name: string | null
    sex: "male" | "female"
    dob: string
    address: string
    contact_number: string
    email: string | null
    civil_status: "single" | "married" | "widowed"
    beneficiary: PreRegistrationBeneficiary | null
}

export type ApprovalPaymentMethod =
    | "cash"
    | "gcash"
    | "card"
    | "credit_card"
    | "bank_transfer"
    | "check"

/** Method-specific columns stored on payment_invoices. */
export interface PreRegistrationPayment {
    id: number
    inv_number: string
    installment_number: number
    amount_due: string
    amount_paid: string
    remaining_balance: string
    status: "pending" | "paid" | "overdue" | "cancelled"
    payment_method: ApprovalPaymentMethod | null
    account_name: string | null
    reference_number: string | null
    bank_name: string | null
    card_type: string | null
    check_number: string | null
    check_date: string | null
    notes: string | null
    paid_at: string | null
    created_at?: string
}

export interface ApprovePreRegistrationRequest {
    remarks?: string | null
    payment_method?: ApprovalPaymentMethod
    account_name?: string | null
    reference_number?: string | null
    bank_name?: string | null
    card_type?: string | null
    check_number?: string | null
    check_date?: string | null
    notes?: string | null
}

export interface RejectPreRegistrationRequest {
    rejection_reason: string
}

export interface CancelPreOrderRequest {
    cancellation_reason: string
}

export interface PreRegistrationCounts {
    pending: number
    approved: number
    rejected: number
    cancelled: number
}

export type PreRegistrationListResponse = ApiResponse<{
    pre_registrations: PreRegistration[]
    counts?: PreRegistrationCounts
}>

export type PreRegistrationResponse = ApiResponse<{
    pre_registration: PreRegistration
    client?: Client
}>
