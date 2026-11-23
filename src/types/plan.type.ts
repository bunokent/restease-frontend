import type { Pagination } from "./shared.types"

// ============ SERVICE PACKAGES ============
export interface ServicePackage {
    id: number;
    casket_id: number | null;
    includes_cremation: boolean;
    name: string;
    description: string;
    status: 'active' | 'inactive';
    available_payment_frequencies: ('monthly' | 'one_time_payment')[];
    price: number;
    base_price: number;
    discount: number;
    one_time_payment_discount: number | null;
    inclusions?: Inclusion[];
    casket: Casket;
    created_at?: string;
}

export interface Casket {
    id: number
    type: string
    color: string
    size: string
    price: number
 
    stock: number
    
    image_path?: string | null
    image_paths?: string[] | null
}

// ============ INCLUSIONS ============
export interface Inclusion {
    id: number;
    name: string;
    description: string;
    created_at?: string;
}

// ============ CLIENTS ============
export interface Client {
    id: string;
    f_name: string;
    l_name: string;
    m_name: string | null;
    sex: 'male' | 'female';
    dob: string;
    address: string;
    contact_number: string;
    email: string | null;
    civil_status: 'single' | 'married' | 'widowed';
    status: 'active' | 'inactive' | 'deceased';
    created_at?: string;
    packages?: ClientPackage[];

    // Derived attribute from backend
    full_name?: string;
    age?: number;
}

// ============ CLIENT PACKAGES ============
export interface ClientPackage {
    id: number;
    package_no: string;
    client_id: string;
    service_package_id: number;
    /**
     * Whether the sold package includes cremation. Snapshotted from the
     * service package at sale time — never inferred from casket_id being
     * null.
     */
    includes_cremation: boolean;
    /**
     * The upgraded casket the package actually carries. Empty while the
     * package still uses the casket included in the service package, and
     * always null for cremation-only packages (no casket).
     */
    casket_id?: number | null;
    quantity: number;
    status: 'active' | 'suspended' | 'transferred' | 'ready_for_use'| 'subject_for_approval' | 'used' | 'inactive' | 'lapsed';
    casket?: Casket | null;
    service_package?: ServicePackage;
    details?: ClientPackageDetail[];
    created_at?: string;
}

// ============ CLIENT PACKAGE DETAILS ============
export interface ClientPackageDetail {
    id: number;
    client_package_id: number;
    installment_term: number | null;
    total_amount: number;
    payment_amount: number | null;
    payment_frequency: 'monthly' | 'one_time_payment';
    payment_status: 'pending' | 'partial' | 'fully_paid' | 'overdue';
    service_status: 'pending' | 'ongoing' | 'completed' | 'cancelled';
    service_start_date: string | null;
    service_end_date: string | null;
    payment_start_date: string;
    payment_end_date: string;
    created_at?: string;
    client_package?: ClientPackage;
    beneficiary?: Beneficiary | null;
    payment_invoices?: PaymentInvoice[];
    consolidated_payment_invoices?: ConsolidatedPaymentInvoice[];

    // Reinstatement / overdue tracking
    reinstatement_used?: boolean;
    consecutive_overdue_months?: number;
    first_inactivation_date?: string | null;
    reinstatement_date?: string | null;
    lapse_date?: string | null;
    lapse_reason?: string | null;

    // Derived fields from backend
    payment_progress?: number;
    remaining_balance?: number;
    total_paid?: number;
}

// ============ BENEFICIARIES ============
export interface Beneficiary {
    id: number;
    client_package_detail_id: number;
    name: string;
    beneficiary_birthdate: string;
    beneficiary_relationship: string;
    status: "active" | "inactive" | "deceased"
    age?: number
    created_at?: string;
}

// ============ PAYMENT INVOICES ============
export interface PaymentInvoice {
    id: number;
    client_package_detail_id: number;
    inv_number: string;
    installment_number: number;
    amount_due: number;
    amount_paid: number;
    status: 'pending' | 'paid' | 'overdue' | 'cancelled';
    payment_method: 'gcash' | 'credit_card' | 'cash' | 'bank_transfer';
    reference_number: string | null;
    notes: string | null;
    consolidated_payment_invoice_id?: number | null;
    paid_at?: string | null;
    created_at?: string;

    // Derived attributes from backend
    due_date?: string;
    is_overdue?: boolean;
    remaining_balance?: string;
}

/** One receipt that groups the monthly invoices settled by a single payment. */
export interface ConsolidatedPaymentInvoice {
    id: number;
    inv_number: string;
    installment_count: number;
    installment_numbers?: number[];
    amount_paid: number | string;
    payment_method: string | null;
    reference_number: string | null;
    notes: string | null;
    paid_at: string | null;
    created_at?: string;
    payment_invoices?: PaymentInvoice[];
}

// ============ CLIENT REQUEST TYPES ============
export type PaymentMethod = 'gcash' | 'credit_card' | 'cash' | 'bank_transfer'

/**
 * The first payment is collected when a package is enrolled. The backend
 * computes the amount (full price for one-time, one month for monthly) and
 * stamps the payment start date as today.
 */
export interface InitialPaymentRequest {
    payment_method: PaymentMethod;
    reference_number?: string | null;
    notes?: string | null;
}

export interface CreateClientRequest {
    // Client
    f_name: string;
    l_name: string;
    m_name?: string | null;
    sex: 'male' | 'female';
    dob: string;
    address: string;
    contact_number: string;
    email: string | null;
    civil_status: 'single' | 'married' | 'widowed';

    // Package
    service_package_id: number;
    installment_term: number | null;
    payment_frequency: 'monthly' | 'one_time_payment';

    // Collected upon enrollment; payment start date is set to today by the API
    initial_payment: InitialPaymentRequest;

    // Beneficiary
    beneficiary: {
        name: string;
        beneficiary_birthdate: string;
        beneficiary_relationship: string;
    } | null;
}

export interface AddPackageRequest {
    service_package_id: number;
    installment_term: number | null;
    payment_frequency: 'monthly' | 'one_time_payment';

    // Collected upon enrollment; payment start date is set to today by the API
    initial_payment: InitialPaymentRequest;

    // Beneficiary
   beneficiary?: {
        name: string;
        beneficiary_birthdate: string;
        beneficiary_relationship: string;
    } | null;

}

export const PAYMENT_FREQUENCIES = [
  'monthly',
  'one_time_payment',
] as const

export type PaymentFrequency = typeof PAYMENT_FREQUENCIES[number]

export interface UpdateClientRequest {
    // Client fields
    f_name: string;
    l_name: string;
    m_name?: string | null;
    sex: 'male' | 'female';
    dob: string;
    address: string;
    contact_number: string;
    email: string | null;
    civil_status: 'single' | 'married' | 'widowed';
}

export interface UpdateClientPackageRequest {
    // Package fields
    service_package_id: number;
    installment_term?: number | null;
    payment_frequency: PaymentFrequency;
    payment_start_date: string;

    /** Upgraded casket id — only applies when swapping to a higher-value casket. */
    casket_id?: number | null;

    // Beneficiary
    beneficiary?: {
        id?: number
        name: string
        beneficiary_birthdate: string
        beneficiary_relationship: string
    } | null;
}

// ============ PAYMENT INVOICE REQUEST TYPES ============
export interface CreatePaymentInvoiceRequest {
  client_package_detail_id: number
}

export interface ProcessPaymentRequest {
    amount_paid: number;
    payment_method: 'gcash' | 'credit_card' | 'cash' | 'bank_transfer';
    reference_number?: string | null;
    notes?: string | null;
}

export interface ProcessPaymentResponse {
    invoices: PaymentInvoice[];
    remaining_unapplied: number;
    reinstatement: boolean;
    consolidated_invoice: ConsolidatedPaymentInvoice | null;
}

export interface InvoiceSummary {
    total_invoices: number;
    total_due: string;
    total_paid: string;
    remaining_balance: string;
    pending_count: number;
    paid_count: number;
    overdue_count: number;
    cancelled_count: number;
}

// API Response wrapper
export interface ApiResponse<T> {
    data: T;
    message: string;
}

export interface ClientStats {
  total: number
  active: number
  inactive: number
  deceased: number
}


export interface ClientPagination extends Pagination {
  data: Client[]
  stats?: ClientStats
}


export interface TransferNewClientPayload {
  f_name: string
  l_name: string
  m_name?: string | null
  sex: "male" | "female"
  dob: string          // YYYY-MM-DD
  address: string
  contact_number: string
  email?: string | null
  civil_status: "single" | "married" | "widowed"
}

export interface TransferPackagePayload {
  beneficiary_id: number
  new_client: TransferNewClientPayload
  notes?: string | null
}

export interface TransferPackageResponse {
  message: string
  data: {
    new_package: ClientPackage
    new_client_id: string
  }
}