import type { Pagination } from "@/types/shared.types";
import type { Transport } from "@/types/transport.type";
import type { JobOrderSummary } from "@/types/manufacturing.type";
import type { FuneralCase } from "@/types/case.type";

export interface Item {
    id: string;
    name: string;
}

export interface ItemDetail {
    id: string;
    description: string;
    item_id: string;
    item: Item;
}

/* ============================================================
 * Create request — discriminated union, matches the 3 backend branches
 * ============================================================ */

// Branch 1: new item + new detail
export type CreateRequestItemNew = {
    is_new_item: true;
    item_name: string;
    item_type: string;
    item_unit: string;
    item_detail_description: string;
    quantity: number;
    reason?: string | null;
    needed_at?: string | null;
    casket_request_id?: number | null;
};

// Branch 2: existing item + new detail
export type CreateRequestItemNewDetail = {
    is_new_item: false;
    item_id: string;
    item_detail_description: string;
    quantity: number;
    reason?: string | null;
    needed_at?: string | null;
    casket_request_id?: number | null;
};

// Branch 3: existing item + existing detail
export type CreateRequestItemExisting = {
    is_new_item: false;
    item_id: string | null;
    item_detail_id: string | null;
    quantity: number;
    reason?: string | null;
    needed_at?: string | null;
    casket_request_id?: number | null;
};

export type CreateRequestItem =
    | CreateRequestItemNew
    | CreateRequestItemNewDetail
    | CreateRequestItemExisting;

export interface CreateRequest {
    user_id: string;
    emp_role: string;
    items: CreateRequestItem[];
}

/* ============================================================
 * API responses
 * ============================================================ */

export type RequestItemStatus =
    | "pending"
    | "approved"
    | "declined"
    | "cancelled"
    | "completed";

export interface RequestItem {
    id: number;
    item_detail_id: string;
    casket_request_id?: number | null;
    quantity: number;
    status: RequestItemStatus;
    reason?: string;
    needed_at?: string;
    image_path?: string | null;
    image_url?: string | null;

    item_detail: ItemDetail;
    request_item_updates?: RequestItemUpdate[];

    /** Compact job-order reference, present when the item is linked. */
    job_order?: JobOrderSummary | null;
}

export interface RequestItemUpdate {
    id?: number;
    request_item_id: number;
    edited_by: string;
    item_detail_id: string | null;
    item_detail_description?: string | null;
    quantity: string | number;
    status: RequestItemStatus;
    reason: string | null;
    needed_at: string;
    image_path?: string | null;
    image_url?: string | null;
    created_at: string;

    item_detail?: ItemDetail
}

export interface Request {
    id: string;
    request_number: string;
    status: RequestItemStatus;
    created_at: string;

    request_items: RequestItem[];

    // Dispatches (transports) tied to this request, present when loaded.
    transports?: Transport[];
}

/* ============================================================
 * Job request types 
 * ============================================================ */

/** Fulfillment record an admin captures while creating the request. */
export interface CreateJobRequestFulfillment {
    service_description: string;
    provider_type: ServiceProviderType;
    provider_employee_id?: string | null;
    service_provider?: string | null;
    provider_contact?: string | null;
    service_date?: string | null;
    estimated_cost?: number | null;
    total_cost: number;
    remarks?: string | null;
}

export interface CreateJobRequest {
    user_id: string;
    job_type: string;
    emp_role: string;
    description: string;
    needed_at?: string | null;
    /** Required when `job_type` is "Cremation" — the case being processed. */
    funeral_case_id?: string | null;
    /**
     * Admin-created requests record the fulfillment up front; the request then
     * starts as ongoing and is closed with a single "Mark as Done" action.
     */
    fulfillment?: CreateJobRequestFulfillment | null;
}

export type JobRequestStatus =
    | "pending"
    | "approved"
    | "disapproved"
    | "in_progress"
    | "pending_verification"
    | "completed"
    | "cancelled";

export interface JobRequest {
    id: string;
    employee_id: string;
    emp_role: string;
    job_type: string;
    description: string;
    status: JobRequestStatus;
    needed_at: string | null;
    rejection_reason?: string | null;
    remarks?: string | null;
    reviewed_at?: string | null;
    submitted_at?: string | null;
    submission_remarks?: string | null;
    correction_reason?: string | null;
    verified_at?: string | null;
    created_at: string;
    completed_at?: string | null;
    employee?: JobRequestEmployee;
    reviewed_by?: JobRequestEmployee | null;
    verified_by?: JobRequestEmployee | null;
    job_fulfillment?: JobFulfillment | null;
    /** The linked funeral case; set on Cremation requests. */
    funeral_case?: FuneralCase | null;
}

/** Minimal shape returned by the backend `EmployeeResource`. */
export interface JobRequestEmployee {
    id: string;
    user_id?: string;
    code?: number;
    f_name: string;
    l_name: string;
    m_name?: string;
    contact_number?: string;
}

export type JobFulfillmentMode = "cash" | "credit";

/** Who performs the work: an in-house employee or an external party. */
export type ServiceProviderType = "in-house" | "third-party";

/** Lifecycle of a fulfillment record. */
export type JobFulfillmentStatus =
    | "in_progress"
    | "pending_verification"
    | "completed"
    | "cancelled";

/** A single completion proof uploaded by the responsible employee. */
export interface JobFulfillmentProof {
    id: string;
    job_fulfillment_id: number;
    file_path: string;
    file_url: string;
    original_name?: string | null;
    uploaded_by?: string | null;
    created_at?: string | null;
}

export interface JobFulfillment {
    id: number;
    fulfillment_number?: string | null;
    job_request_id: string;
    service_description?: string | null;
    provider_type: ServiceProviderType;
    provider_employee_id?: string | null;
    provider_employee?: JobRequestEmployee | null;
    /** External provider name (company or individual). */
    service_provider?: string | null;
    /** External provider contact information. */
    provider_contact?: string | null;
    service_date?: string | null;
    quantity: number;
    unit_price: number;
    estimated_cost?: number | null;
    total_cost: number;
    cost_adjustment_reason?: string | null;
    cost_adjusted_by?: string | null;
    status: JobFulfillmentStatus;
    remarks?: string | null;
    created_by?: string | null;
    created_at?: string | null;
    completed_at?: string | null;
    mode_of_payment?: JobFulfillmentMode | null;
    proofs?: JobFulfillmentProof[];
    /** Derived display label for whichever provider type is in use. */
    provider_label?: string | null;
}

export interface CreateJobFulfillmentPayload {
    job_request_id: string;
    service_description: string;
    provider_type: ServiceProviderType;
    provider_employee_id?: string | null;
    service_provider?: string | null;
    provider_contact?: string | null;
    service_date?: string | null;
    /** Optional — defaults to 1 when omitted. */
    quantity?: number;
    /** Optional — the admin records the final cost directly. */
    unit_price?: number;
    estimated_cost?: number | null;
    total_cost: number;
    remarks?: string | null;
}

export interface UpdateJobFulfillmentPayload {
    service_description?: string;
    provider_type?: ServiceProviderType;
    provider_employee_id?: string | null;
    service_provider?: string | null;
    provider_contact?: string | null;
    service_date?: string | null;
    quantity?: number;
    unit_price?: number;
    estimated_cost?: number | null;
    total_cost?: number;
    remarks?: string | null;
    cost_adjustment_reason?: string | null;
}

export interface SubmitJobProofPayload {
    submission_remarks?: string | null;
    proofs: File[];
}

export interface JobRequestStats {
    total: number;
    pending: number;
    approved: number;
    disapproved: number;
    in_progress: number;
    pending_verification: number;
    completed: number;
    cancelled: number;
}

export interface JobRequestListResponse {
    requests: JobRequest[];
    stats: JobRequestStats;
}

/** Paginated admin job-request queue (Laravel paginator + aggregate stats). */
export interface JobRequestPagination extends Pagination {
    data: JobRequest[];
    stats: JobRequestStats;
}

export interface UpdateJobRequest {
    job_type: string;
    description: string;
    needed_at?: string | null;
    emp_role: string;
    status?: JobRequestStatus;
}

// REQUEST TYPES
// export type EditableItem = {
//     id?: string | number;
//     item_id: string;
//     item_detail_id: string;
//     quantity: number;
//     reason: string;
//     needed_at: string | null;
//     isNew?: boolean;
//     tempId?: string;
//     isOtherItem?: boolean;
//     isOtherDetail?: boolean;
//     item_name?: string;
//     item_type?: string;
//     item_unit?: string;
//     item_detail_description?: string;
// };

/* ============================================================
 * Update / edit payloads (kept for edit flows)
 * ============================================================ */

export interface UpdateRequestItemPayload {
    item_detail_id: string | null;
    item_id?: string | null; 
    is_new_item?: boolean;             
    item_name?: string;                      
    item_type?: string;
    item_unit?: string;
    item_detail_description?: string;       
    quantity: number;
    reason?: string | null;
    needed_at?: string | null;
    casket_request_id?: number | null;

    image?: File | null;
    remove_image?: boolean;
}

export interface AddRequestItemPayload extends UpdateRequestItemPayload {}

export interface CancelRequestItemPayload {
    reason?: string | null;
}

/* ============================================================
 * Cash Disbursement & Cash Reimbursement Requests
 * ============================================================ */

export type PaymentMethod = "cash" | "cheque" | "bank_transfer" | "online";

/**
 * Shared approval/release workflow:
 * pending -> awaiting_* -> completed
 * Recording the release generates the employee-signed form and closes the
 * request. A request may also be rejected, returned for correction, or
 * cancelled.
 */
export type CashRequestWorkflowStatus =
    | "pending"
    | "approved"
    | "awaiting_disbursement"
    | "awaiting_payment"
    | "awaiting_release"
    | "completed"
    | "returned"
    | "rejected"
    | "cancelled";

export type CashDisbursementStatus =
    | CashRequestWorkflowStatus
    | "disbursed";

export type CashReimbursementStatus =
    | CashRequestWorkflowStatus
    | "paid";

export type CashAdvanceStatus =
    | CashRequestWorkflowStatus
    | "released";

export type CashAdvancePaymentStatus = "ongoing" | "paid";

export type CashRequestKind = "disbursement" | "reimbursement" | "advance";

/** What happened in a cash request's history trail. */
export type CashRequestHistoryAction =
    | "created"
    | "updated"
    | "returned"
    | "resubmitted"
    | "cancelled"
    | "approved"
    | "rejected"
    | "released"
    /** Legacy step of the removed signed-form hand-off. */
    | "awaiting_signature"
    | "completed";

/** A single field change recorded in the history trail. */
export interface CashRequestChange {
    field: string;
    label: string;
    from: string | null;
    to: string | null;
}

/** One entry of a cash request's history trail. */
export interface CashRequestUpdate {
    id: number;
    action: CashRequestHistoryAction;
    status: string | null;
    changes: CashRequestChange[];
    note: string | null;
    created_at: string;
    edited_by?: CashRequestEmployee | null;
}

/** Minimal shape of the purchase order a disbursement pays for. */
export interface CashRequestPurchaseOrder {
    id: string;
    po_number: string;
    status: string;
    total: number;
}

/** Minimal shape returned by the backend `EmployeeResource`. */
export interface CashRequestEmployee {
    id: string;
    user_id?: string;
    code?: number;
    f_name: string;
    l_name: string;
    m_name?: string;
    contact_number?: string;
}

export interface CashDisbursementRequest {
    id: string;
    request_number: string;
    employee_id: string;
    /** Set when the request was raised from a payroll period's disbursement. */
    payroll_period_id: string | null;
    /** Set when the request was raised automatically from a purchase order. */
    purchase_order_id: string | null;
    purpose: string;
    expense_category: string;
    /** Raw model — a `decimal:2` column serializes as a string. */
    requested_amount: number | string;
    /** Remaining unspent amount, drawn down as payments are recorded. */
    balance: number | string;
    /**
     * Cash handed back but not yet confirmed received by the administrator.
     * Reserved against the balance, so it does not reduce `balance` until the
     * admin confirms receipt.
     */
    pending_return_amount?: number | string;
    /** `balance` minus `pending_return_amount` — the cash still returnable. */
    returnable_balance?: number | string;
    required_disbursement_date: string;
    payment_method: PaymentMethod;
    supporting_document_path: string | null;
    supporting_document_url: string | null;
    status: CashDisbursementStatus;
    reviewed_at: string | null;
    rejection_reason: string | null;
    return_reason: string | null;
    returned_at: string | null;
    actual_disbursed_amount: number | string | null;
    disbursed_at: string | null;
    actual_payment_method: PaymentMethod | null;
    reference_number: string | null;
    form_generated_at: string | null;
    completed_at: string | null;
    remarks: string | null;
    created_at: string;
    updated_at: string;
    employee?: CashRequestEmployee;
    reviewed_by?: CashRequestEmployee | null;
    form_generated_by?: CashRequestEmployee | null;
    completed_by?: CashRequestEmployee | null;
    /** The purchase order this disbursement pays for, when raised from one. */
    purchase_order?: CashRequestPurchaseOrder | null;
    /** History trail — every edit and workflow step of the request. */
    updates?: CashRequestUpdate[];
}

export interface CashReimbursementRequest {
    id: string;
    reimbursement_number: string;
    employee_id: string;
    expense_date: string;
    expense_category: string;
    expense_description: string;
    business_justification: string;
    reimbursement_amount: number;
    payment_method: PaymentMethod;
    receipt_path: string | null;
    receipt_url: string | null;
    status: CashReimbursementStatus;
    reviewed_at: string | null;
    rejection_reason: string | null;
    return_reason: string | null;
    returned_at: string | null;
    actual_reimbursed_amount: number | null;
    paid_at: string | null;
    actual_payment_method: PaymentMethod | null;
    payment_reference_number: string | null;
    form_generated_at: string | null;
    completed_at: string | null;
    remarks: string | null;
    created_at: string;
    updated_at: string;
    employee?: CashRequestEmployee;
    reviewed_by?: CashRequestEmployee | null;
    form_generated_by?: CashRequestEmployee | null;
    completed_by?: CashRequestEmployee | null;
    /** History trail — every edit and workflow step of the request. */
    updates?: CashRequestUpdate[];
}

/** Cash advances are always paid in cash — no payment method is stored. */
export interface CashAdvanceRequest {
    id: string;
    advance_number: string;
    employee_id: string;
    advance_amount: number;
    required_date: string;
    status: CashAdvanceStatus;
    reviewed_at: string | null;
    rejection_reason: string | null;
    return_reason: string | null;
    returned_at: string | null;
    actual_released_amount: number | null;
    released_at: string | null;
    form_generated_at: string | null;
    completed_at: string | null;
    payment_status?: CashAdvancePaymentStatus | null;
    remarks: string | null;
    created_at: string;
    updated_at: string;
    employee?: CashRequestEmployee;
    reviewed_by?: CashRequestEmployee | null;
    form_generated_by?: CashRequestEmployee | null;
    completed_by?: CashRequestEmployee | null;
    /** History trail — every edit and workflow step of the request. */
    updates?: CashRequestUpdate[];
}

export type CashRequest =
    | CashDisbursementRequest
    | CashReimbursementRequest
    | CashAdvanceRequest;

export interface CreateCashDisbursementRequest {
    purpose: string;
    expense_category: string;
    requested_amount: number;
    required_disbursement_date: string;
    payment_method: PaymentMethod;
    supporting_document?: File | null;
    remarks?: string | null;
}

export interface CreateCashReimbursementRequest {
    expense_date: string;
    expense_category: string;
    expense_description: string;
    business_justification: string;
    reimbursement_amount: number;
    payment_method: PaymentMethod;
    receipt?: File | null;
    remarks?: string | null;
}

export interface CreateCashAdvanceRequest {
    advance_amount: number;
    required_date: string;
    remarks?: string | null;
}

/**
 * Editable fields of a cash request. Only allowed while the request is
 * `pending` or `returned`; the owner (requester) performs the update.
 */
export interface UpdateCashDisbursementRequest {
    purpose?: string;
    expense_category?: string;
    requested_amount?: number;
    required_disbursement_date?: string;
    payment_method?: PaymentMethod;
    supporting_document?: File | null;
    /** Set to true to detach the currently stored supporting document. */
    remove_supporting_document?: boolean;
    remarks?: string | null;
}

export interface UpdateCashReimbursementRequest {
    expense_date?: string;
    expense_category?: string;
    expense_description?: string;
    business_justification?: string;
    reimbursement_amount?: number;
    payment_method?: PaymentMethod;
    receipt?: File | null;
    /** Set to true to detach the currently stored receipt. */
    remove_receipt?: boolean;
    remarks?: string | null;
}

export interface UpdateCashAdvanceRequest {
    advance_amount?: number;
    required_date?: string;
    remarks?: string | null;
}

export interface ReleaseCashDisbursementPayload {
    actual_disbursed_amount: number;
    disbursed_at: string;
    actual_payment_method: PaymentMethod;
    reference_number: string;
    remarks?: string | null;
}

export interface ReleaseCashReimbursementPayload {
    actual_reimbursed_amount: number;
    paid_at: string;
    actual_payment_method: PaymentMethod;
    payment_reference_number: string;
    remarks?: string | null;
}

export interface ReleaseCashAdvancePayload {
    actual_released_amount: number;
    released_at: string;
    remarks?: string | null;
}

export interface CashRequestStats {
    total: number;
    pending: number;
    approved: number;
    awaiting_disbursement?: number;
    awaiting_payment?: number;
    awaiting_release?: number;
    completed?: number;
    returned?: number;
    rejected: number;
    cancelled: number;
    disbursed?: number;
    paid?: number;
    released?: number;
}

export interface CashRequestListResponse<T> {
    requests: T[];
    stats: CashRequestStats;
}

/** Paginated admin cash-request queue (Laravel paginator + aggregate stats). */
export interface CashRequestPagination<T> extends Pagination {
    data: T[];
    stats: CashRequestStats;
}

/* ============================================================
 * Cash Returns — unused cash handed back against a disbursement
 * ============================================================ */

export interface CashReturn {
    id: string;
    cash_disbursement_request_id: string;
    return_number: string;
    amount: number | string;
    /** returned -> received (the admin confirms receipt). */
    status: "returned" | "received" | string;
    /** When the custodian returned the cash. */
    returned_at: string;
    /** When the administrator received the cash. */
    received_at?: string | null;
    remarks: string | null;
    created_at?: string;
    /** Loaded relation — the employee who returned the cash. */
    returned_by?: CashRequestEmployee | null;
    /** Loaded relation — the administrator who received it. */
    received_by?: CashRequestEmployee | null;
    /** The disbursement the cash was returned against. */
    cash_disbursement?: CashDisbursementRequest | null;
}

export interface CashReturnStats {
    total: number;
    total_amount: number;
    this_month: number;
}

export interface CashReturnPagination extends Pagination {
    data: CashReturn[];
    returns: CashReturn[];
    stats: CashReturnStats;
}

export interface CreateCashReturnRequest {
    amount: number;
    remarks?: string | null;
}