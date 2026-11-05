import type { AxiosError } from "axios";
import { api } from "@/lib/axios";
import type { JobOrderSummary } from "@/types/manufacturing.type";
import type {
    CreateJobRequest,
    UpdateJobRequest,
    JobRequest,
    JobRequestPagination,
    JobFulfillment,
    CreateJobFulfillmentPayload,
    UpdateJobFulfillmentPayload,
    SubmitJobProofPayload,
    UpdateRequestItemPayload,
    AddRequestItemPayload,
    CancelRequestItemPayload,
    CashDisbursementRequest,
    CashReimbursementRequest,
    CashAdvanceRequest,
    CashRequestListResponse,
    CashRequestPagination,
    CreateCashDisbursementRequest,
    CreateCashReimbursementRequest,
    CreateCashAdvanceRequest,
    UpdateCashDisbursementRequest,
    UpdateCashReimbursementRequest,
    UpdateCashAdvanceRequest,
    ReleaseCashDisbursementPayload,
    ReleaseCashReimbursementPayload,
    ReleaseCashAdvancePayload,
    CashReturn,
    CashReturnPagination,
    CreateCashReturnRequest,
} from "@/types/requisition.type";

// =========== ITEM REQUEST SERVICES ===============
export const fetchItems = async () => {
    try {
        const response = await api.get("/api/item-request");

        if (response.status === 200) {
            return response.data;
        }
    } catch (error) {
        throw error as AxiosError;
    }
};

export const fetchItemDetails =  (itemId: string) => {
    return api.get(`/api/item-request/item-details/${itemId}`);
};

export const fetchUserRequests = async (userId: string) => {
    try {
        const response = await api.get(`/api/item-request/user/${userId}`);
        if (response.status === 200) {
            return response.data;
        }
    } catch (error) {
        throw error as AxiosError;
    }
}

export const fetchUserRequest = async (requestId: string) => {
    try {
        const response = await api.get(`/api/item-request/${requestId}`);
        if (response.status === 200) {
            return response.data;
        }
    } catch (error) {
        throw error as AxiosError;
    }
}

/** Payload returned by the manufacturing dashboard resource. */
interface DashboardJobOrder {
    id: number;
    deadline: string | null;
    casket?: {
        type?: string | null;
        color?: string | null;
        size?: string | null;
    } | null;
    manufactured_casket?: {
        serial_num?: string | null;
        status?: JobOrderSummary["status"];
    } | null;
}

/**
 * Job orders the signed-in manufacturing worker can attach to a request item.
 * Only carpenters, painters, and designers have job orders to choose from.
 */
export async function fetchSelectableJobOrders(
    userId: string
): Promise<JobOrderSummary[]> {
    const response = await api.get<{ data: DashboardJobOrder[] }>(
        `/api/item-request/job-orders/${userId}`
    );

    return (response.data.data ?? []).map((job) => {
        const casketLabel = [job.casket?.color, job.casket?.type]
            .filter(Boolean)
            .join(" ");

        return {
            id: job.id,
            serial_num: job.manufactured_casket?.serial_num ?? null,
            status: job.manufactured_casket?.status ?? null,
            casket_name: casketLabel ? `${casketLabel} Casket` : null,
            deadline: job.deadline ?? null,
        };
    });
}

export const createRequest = async (data: FormData) => {
    try {
        const response = await api.post(
            "/api/item-request/create",
            data,
            {
                headers: { "Content-Type": "multipart/form-data" },
            }
        );

        if (response.status === 201) {
            return response.data;
        }
    } catch (error) {
        throw error as AxiosError;
    }
};

export const cancelRequest = async (requestId: string) => {
    try {
        const response = await api.post(`/api/item-request/cancel/${requestId}`);

        if (response.status === 200) {
            return response.data;
        }
    } catch (error) {
        throw error as AxiosError;
    }
}

export async function updateRequestItem(
    itemId: number,
    payload: UpdateRequestItemPayload
) {
    const hasImage = payload.image instanceof File;

    if (hasImage || payload.remove_image) {
        const fd = new FormData();

        Object.entries(payload).forEach(([key, value]) => {
            if (value === undefined || value === null) return;

            if (key === "image" && value instanceof File) {
                fd.append("image", value);
            } else if (typeof value === "boolean") {
                fd.append(key, value ? "1" : "0");
            } else {
                fd.append(key, String(value));
            }
        });

        fd.append("_method", "PUT");

        return api.post(`/api/item-request/update/${itemId}`, fd, {
            headers: { "Content-Type": "multipart/form-data" },
        });
    }

    return api.put(`/api/item-request/update/${itemId}`, payload);
}

export async function addRequestItem(
    requestId: string,
    payload: AddRequestItemPayload
) {
    const response = await api.post(`/api/item-request/add/${requestId}`, payload);
    return response.data;
}

export async function cancelRequestItem(
    requestId: number | string,
    requestItemId: number | string,
    payload?: CancelRequestItemPayload
) {
    const response = await api.post(`/api/item-request/cancel/${requestId}/item/${requestItemId}`, {
        data: payload ?? {},
    });
    return response.data;
}


// =========== JOB REQUEST SERVICES ===============
export async function fetchUserJobRequests(userId: string) {
    const response = await api.get(`/api/job-request/${userId}`);
    return response; 
}

export const createJobRequest = async (data: CreateJobRequest) => {
    try {
        const response = await api.post(
            "/api/job-request/create",
            data
        );

        if (response.status === 201) {
            return response.data.data;
        }
    } catch (error) {
        throw error as AxiosError;
    }
};

export async function cancelJobRequest(id: string) {
    return api.patch(`/api/job-request/cancel/${id}`);
}

export async function updateJobRequest(id: string, data: Partial<UpdateJobRequest>) {
    return api.put(`/api/job-request/update/${id}`, data);
}

// ---------- Admin job request processing ----------

interface JobRequestQuery {
    status?: string;
    search?: string;
    page?: number;
    per_page?: number;
}

/** Admin processing queue — paginated job requests with optional filters + stats. */
export async function fetchJobRequests(query: JobRequestQuery = {}) {
    const response = await api.get<{ data: JobRequestPagination }>(
        "/api/job-request",
        { params: query }
    );
    return response.data.data;
}

/** Admin: fetch a single job request (with fulfillment + proofs) for the detail page. */
export async function fetchJobRequest(id: string) {
    const response = await api.get<{ data: JobRequest }>(
        `/api/job-request/details/${id}`
    );
    return response.data.data;
}

export async function approveJobRequest(id: string, remarks?: string) {
    const response = await api.patch<{ data: JobRequest }>(
        `/api/job-request/${id}/approve`,
        { remarks }
    );
    return response.data.data;
}

export async function rejectJobRequest(id: string, rejection_reason: string) {
    const response = await api.patch<{ data: JobRequest }>(
        `/api/job-request/${id}/reject`,
        { rejection_reason }
    );
    return response.data.data;
}

/**
 * Admin: verify a pending-verification submission and mark the request
 * as completed.
 */
export async function verifyJobRequest(id: string) {
    const response = await api.patch<{ data: JobRequest }>(
        `/api/job-request/${id}/verify`
    );
    return response.data.data;
}

/**
 * Admin: return a submission to the employee with a correction reason.
 */
export async function returnJobRequest(id: string, correction_reason: string) {
    const response = await api.patch<{ data: JobRequest }>(
        `/api/job-request/${id}/return`,
        { correction_reason }
    );
    return response.data.data;
}

// =========== JOB FULFILLMENT RECORD SERVICES ===============

interface JobFulfillmentQuery {
    status?: string;
    search?: string;
    page?: number;
    per_page?: number;
}

/** Admin listing of every fulfillment record. */
export async function fetchJobFulfillments(query: JobFulfillmentQuery = {}) {
    const response = await api.get<{ data: JobRequestPagination }>(
        "/api/job-fulfillments",
        { params: query }
    );
    return response.data.data;
}

export async function fetchJobFulfillment(id: number) {
    const response = await api.get<{ data: JobFulfillment }>(
        `/api/job-fulfillments/${id}`
    );
    return response.data.data;
}

/** Admin: create the fulfillment record for an approved job request. */
export async function createJobFulfillment(payload: CreateJobFulfillmentPayload) {
    const response = await api.post<{ data: JobFulfillment }>(
        "/api/job-fulfillments/create",
        payload
    );
    return response.data.data;
}

/**
 * Admin: edit a fulfillment record. `cost_adjustment_reason` is required by
 * the backend whenever the cost fields change.
 */
export async function updateJobFulfillment(
    id: number,
    payload: UpdateJobFulfillmentPayload
) {
    const response = await api.patch<{ data: JobFulfillment }>(
        `/api/job-fulfillments/${id}/update`,
        payload
    );
    return response.data.data;
}

/**
 * Employee: upload completion proof(s). Reused for additional proof after the
 * admin returns a submission for correction.
 */
export async function submitJobProof(
    fulfillmentId: number,
    payload: SubmitJobProofPayload
) {
    const formData = new FormData();

    if (payload.submission_remarks) {
        formData.append("submission_remarks", payload.submission_remarks);
    }

    payload.proofs.forEach((file) => formData.append("proofs[]", file));

    const response = await api.post<{ data: JobFulfillment }>(
        `/api/job-fulfillments/${fulfillmentId}/proofs`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
    );
    return response.data.data;
}

/** Remove a single uploaded proof. */
export async function deleteJobProof(proofId: string) {
    const response = await api.delete<{ message: string }>(
        `/api/job-fulfillments/proofs/${proofId}`
    );
    return response.data;
}

/** Download the fulfillment record as a PDF. */
export async function downloadFulfillmentPdf(
    id: number,
    fulfillmentNumber?: string | null
) {
    const response = await api.get(`/api/job-fulfillments/${id}/pdf`, {
        responseType: "blob",
    });

    const blob = new Blob([response.data], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fulfillmentNumber || "fulfillment-record"}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// =========== PDF DOWNLOAD HELPER ===============

async function downloadPdf(url: string, filename: string) {
    const response = await api.get(url, { responseType: "blob" });

    const blob = new Blob([response.data], { type: "application/pdf" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${filename}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
}

// =========== CASH DISBURSEMENT REQUEST SERVICES ===============

interface CashRequestQuery {
    scope?: "mine" | "all";
    status?: string;
    search?: string;
    page?: number;
    per_page?: number;
}

/** Build a FormData body for a create request, appending the file when present. */
function buildCashRequestFormData(
    payload: Record<string, string | number | null | undefined>,
    fileField: string,
    file?: File | null
): FormData {
    const formData = new FormData();

    Object.entries(payload).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") return;
        formData.append(key, String(value));
    });

    if (file) {
        formData.append(fileField, file);
    }

    return formData;
}

export async function fetchCashDisbursementRequests(query: CashRequestQuery = {}) {
    const response = await api.get<{ data: CashRequestListResponse<CashDisbursementRequest> }>(
        "/api/cash-disbursement-request",
        { params: query }
    );
    return response.data.data;
}

/** Admin queue — paginated disbursement requests across all employees. */
export async function fetchAdminCashDisbursementRequests(query: CashRequestQuery = {}) {
    const response = await api.get<{ data: CashRequestPagination<CashDisbursementRequest> }>(
        "/api/cash-disbursement-request",
        { params: { ...query, scope: "all" } }
    );
    return response.data.data;
}

export async function fetchCashDisbursementRequest(id: string) {
    const response = await api.get<{ data: CashDisbursementRequest }>(
        `/api/cash-disbursement-request/${id}`
    );
    return response.data.data;
}

export async function createCashDisbursementRequest(payload: CreateCashDisbursementRequest) {
    const { supporting_document, ...rest } = payload;

    const formData = buildCashRequestFormData(rest, "supporting_document", supporting_document);

    const response = await api.post<{ data: CashDisbursementRequest }>(
        "/api/cash-disbursement-request/create",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
    );

    return response.data.data;
}

export async function cancelCashDisbursementRequest(id: string) {
    const response = await api.patch<{ data: CashDisbursementRequest }>(
        `/api/cash-disbursement-request/${id}/cancel`
    );
    return response.data.data;
}

/**
 * Owner: edit a disbursement request while it is still `pending` or was
 * `returned` for correction. Sent as multipart so a new supporting document
 * (or its removal) can travel with the field changes.
 */
export async function updateCashDisbursementRequest(
    id: string,
    payload: UpdateCashDisbursementRequest
) {
    const { supporting_document, remove_supporting_document, ...rest } = payload;

    const formData = buildCashRequestFormData(
        {
            ...rest,
            remove_supporting_document: remove_supporting_document ? 1 : undefined,
        },
        "supporting_document",
        supporting_document
    );

    // Laravel only parses multipart bodies on POST/PUT — spoof the PATCH.
    formData.append("_method", "PATCH");

    const response = await api.post<{ data: CashDisbursementRequest }>(
        `/api/cash-disbursement-request/${id}/update`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
    );

    return response.data.data;
}

export async function approveCashDisbursementRequest(id: string, remarks?: string) {
    const response = await api.patch<{ data: CashDisbursementRequest }>(
        `/api/cash-disbursement-request/${id}/approve`,
        { remarks }
    );
    return response.data.data;
}

export async function rejectCashDisbursementRequest(id: string, rejection_reason: string) {
    const response = await api.patch<{ data: CashDisbursementRequest }>(
        `/api/cash-disbursement-request/${id}/reject`,
        { rejection_reason }
    );
    return response.data.data;
}

export async function disburseCashDisbursementRequest(
    id: string,
    payload: ReleaseCashDisbursementPayload
) {
    const response = await api.patch<{ data: CashDisbursementRequest }>(
        `/api/cash-disbursement-request/${id}/disburse`,
        payload
    );
    return response.data.data;
}

export async function returnCashDisbursementRequest(
    id: string,
    return_reason: string
) {
    const response = await api.patch<{ data: CashDisbursementRequest }>(
        `/api/cash-disbursement-request/${id}/return`,
        { return_reason }
    );
    return response.data.data;
}

export async function resubmitCashDisbursementRequest(id: string) {
    const response = await api.patch<{ data: CashDisbursementRequest }>(
        `/api/cash-disbursement-request/${id}/resubmit`
    );
    return response.data.data;
}

export async function awaitCashDisbursementSignature(id: string) {
    const response = await api.patch<{ data: CashDisbursementRequest }>(
        `/api/cash-disbursement-request/${id}/await-signature`
    );
    return response.data.data;
}

export async function completeCashDisbursementRequest(
    id: string,
    signed_at?: string
) {
    const response = await api.patch<{ data: CashDisbursementRequest }>(
        `/api/cash-disbursement-request/${id}/complete`,
        { signed_at }
    );
    return response.data.data;
}

/** Download the generated disbursement form as a PDF. */
export async function downloadCashDisbursementForm(
    id: string,
    requestNumber?: string | null
) {
    await downloadPdf(
        `/api/cash-disbursement-request/${id}/form`,
        requestNumber || "cash-disbursement-form"
    );
}

// =========== CASH RETURN SERVICES ===============

export async function fetchCashReturns(
    query: { search?: string; page?: number; per_page?: number } = {}
) {
    const response = await api.get<{ data: CashReturnPagination }>(
        "/api/cash-returns",
        { params: query }
    );
    return response.data.data;
}

export async function fetchCashReturn(id: string) {
    const response = await api.get<{ data: CashReturn }>(
        `/api/cash-returns/${id}`
    );
    return response.data.data;
}

/** Issue a cash return against a disbursement's remaining balance. */
export async function createCashReturn(
    disbursementId: string,
    payload: CreateCashReturnRequest
) {
    const response = await api.post<{ data: CashReturn }>(
        `/api/cash-disbursement-request/${disbursementId}/returns`,
        payload
    );
    return response.data.data;
}

/** Administrator confirms a cash return was received (issued -> received). */
export async function receiveCashReturn(id: string) {
    const response = await api.post<{ data: CashReturn }>(
        `/api/cash-returns/${id}/receive`
    );
    return response.data.data;
}

export async function downloadCashReturnForm(
    id: string,
    returnNumber?: string | null
) {
    await downloadPdf(
        `/api/cash-returns/${id}/form`,
        returnNumber || "cash-return-form"
    );
}

// =========== CASH REIMBURSEMENT REQUEST SERVICES ===============

export async function fetchCashReimbursementRequests(query: CashRequestQuery = {}) {
    const response = await api.get<{ data: CashRequestListResponse<CashReimbursementRequest> }>(
        "/api/cash-reimbursement-request",
        { params: query }
    );
    return response.data.data;
}

/** Admin queue — paginated reimbursement requests across all employees. */
export async function fetchAdminCashReimbursementRequests(query: CashRequestQuery = {}) {
    const response = await api.get<{ data: CashRequestPagination<CashReimbursementRequest> }>(
        "/api/cash-reimbursement-request",
        { params: { ...query, scope: "all" } }
    );
    return response.data.data;
}

export async function fetchCashReimbursementRequest(id: string) {
    const response = await api.get<{ data: CashReimbursementRequest }>(
        `/api/cash-reimbursement-request/${id}`
    );
    return response.data.data;
}

export async function createCashReimbursementRequest(payload: CreateCashReimbursementRequest) {
    const { receipt, ...rest } = payload;

    const formData = buildCashRequestFormData(rest, "receipt", receipt);

    const response = await api.post<{ data: CashReimbursementRequest }>(
        "/api/cash-reimbursement-request/create",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
    );

    return response.data.data;
}

export async function cancelCashReimbursementRequest(id: string) {
    const response = await api.patch<{ data: CashReimbursementRequest }>(
        `/api/cash-reimbursement-request/${id}/cancel`
    );
    return response.data.data;
}

/**
 * Owner: edit a reimbursement request while it is still `pending` or was
 * `returned` for correction. Sent as multipart so a new receipt (or its
 * removal) can travel with the field changes.
 */
export async function updateCashReimbursementRequest(
    id: string,
    payload: UpdateCashReimbursementRequest
) {
    const { receipt, remove_receipt, ...rest } = payload;

    const formData = buildCashRequestFormData(
        { ...rest, remove_receipt: remove_receipt ? 1 : undefined },
        "receipt",
        receipt
    );

    // Laravel only parses multipart bodies on POST/PUT — spoof the PATCH.
    formData.append("_method", "PATCH");

    const response = await api.post<{ data: CashReimbursementRequest }>(
        `/api/cash-reimbursement-request/${id}/update`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
    );

    return response.data.data;
}

export async function approveCashReimbursementRequest(id: string, remarks?: string) {
    const response = await api.patch<{ data: CashReimbursementRequest }>(
        `/api/cash-reimbursement-request/${id}/approve`,
        { remarks }
    );
    return response.data.data;
}

export async function rejectCashReimbursementRequest(id: string, rejection_reason: string) {
    const response = await api.patch<{ data: CashReimbursementRequest }>(
        `/api/cash-reimbursement-request/${id}/reject`,
        { rejection_reason }
    );
    return response.data.data;
}

export async function payCashReimbursementRequest(
    id: string,
    payload: ReleaseCashReimbursementPayload
) {
    const response = await api.patch<{ data: CashReimbursementRequest }>(
        `/api/cash-reimbursement-request/${id}/pay`,
        payload
    );
    return response.data.data;
}

export async function returnCashReimbursementRequest(
    id: string,
    return_reason: string
) {
    const response = await api.patch<{ data: CashReimbursementRequest }>(
        `/api/cash-reimbursement-request/${id}/return`,
        { return_reason }
    );
    return response.data.data;
}

export async function resubmitCashReimbursementRequest(id: string) {
    const response = await api.patch<{ data: CashReimbursementRequest }>(
        `/api/cash-reimbursement-request/${id}/resubmit`
    );
    return response.data.data;
}

export async function awaitCashReimbursementSignature(id: string) {
    const response = await api.patch<{ data: CashReimbursementRequest }>(
        `/api/cash-reimbursement-request/${id}/await-signature`
    );
    return response.data.data;
}

export async function completeCashReimbursementRequest(
    id: string,
    signed_at?: string
) {
    const response = await api.patch<{ data: CashReimbursementRequest }>(
        `/api/cash-reimbursement-request/${id}/complete`,
        { signed_at }
    );
    return response.data.data;
}

/** Download the generated reimbursement form as a PDF. */
export async function downloadCashReimbursementForm(
    id: string,
    reimbursementNumber?: string | null
) {
    await downloadPdf(
        `/api/cash-reimbursement-request/${id}/form`,
        reimbursementNumber || "cash-reimbursement-form"
    );
}

// =========== CASH ADVANCE REQUEST SERVICES ===============

export async function fetchCashAdvanceRequests(query: CashRequestQuery = {}) {
    const response = await api.get<{ data: CashRequestListResponse<CashAdvanceRequest> }>(
        "/api/cash-advance-request",
        { params: query }
    );
    return response.data.data;
}

/** Admin / HR queue — paginated advance requests across all employees. */
export async function fetchAdminCashAdvanceRequests(query: CashRequestQuery = {}) {
    const response = await api.get<{ data: CashRequestPagination<CashAdvanceRequest> }>(
        "/api/cash-advance-request",
        { params: { ...query, scope: "all" } }
    );
    return response.data.data;
}

export async function fetchCashAdvanceRequest(id: string) {
    const response = await api.get<{ data: CashAdvanceRequest }>(
        `/api/cash-advance-request/${id}`
    );
    return response.data.data;
}

export async function createCashAdvanceRequest(payload: CreateCashAdvanceRequest) {
    const response = await api.post<{ data: CashAdvanceRequest }>(
        "/api/cash-advance-request/create",
        payload
    );

    return response.data.data;
}

export async function cancelCashAdvanceRequest(id: string) {
    const response = await api.patch<{ data: CashAdvanceRequest }>(
        `/api/cash-advance-request/${id}/cancel`
    );
    return response.data.data;
}

/**
 * Owner: edit an advance request while it is still `pending` or was
 * `returned` for correction. Cash advances carry no documents — the editable
 * fields are the amount, required date, payment method and remarks.
 */
export async function updateCashAdvanceRequest(
    id: string,
    payload: UpdateCashAdvanceRequest
) {
    const response = await api.patch<{ data: CashAdvanceRequest }>(
        `/api/cash-advance-request/${id}/update`,
        payload
    );

    return response.data.data;
}

export async function approveCashAdvanceRequest(id: string, remarks?: string) {
    const response = await api.patch<{ data: CashAdvanceRequest }>(
        `/api/cash-advance-request/${id}/approve`,
        { remarks }
    );
    return response.data.data;
}

export async function rejectCashAdvanceRequest(id: string, rejection_reason: string) {
    const response = await api.patch<{ data: CashAdvanceRequest }>(
        `/api/cash-advance-request/${id}/reject`,
        { rejection_reason }
    );
    return response.data.data;
}

export async function releaseCashAdvanceRequest(
    id: string,
    payload: ReleaseCashAdvancePayload
) {
    const response = await api.patch<{ data: CashAdvanceRequest }>(
        `/api/cash-advance-request/${id}/release`,
        payload
    );
    return response.data.data;
}

export async function returnCashAdvanceRequest(id: string, return_reason: string) {
    const response = await api.patch<{ data: CashAdvanceRequest }>(
        `/api/cash-advance-request/${id}/return`,
        { return_reason }
    );
    return response.data.data;
}

export async function resubmitCashAdvanceRequest(id: string) {
    const response = await api.patch<{ data: CashAdvanceRequest }>(
        `/api/cash-advance-request/${id}/resubmit`
    );
    return response.data.data;
}

export async function awaitCashAdvanceSignature(id: string) {
    const response = await api.patch<{ data: CashAdvanceRequest }>(
        `/api/cash-advance-request/${id}/await-signature`
    );
    return response.data.data;
}

export async function completeCashAdvanceRequest(id: string, signed_at?: string) {
    const response = await api.patch<{ data: CashAdvanceRequest }>(
        `/api/cash-advance-request/${id}/complete`,
        { signed_at }
    );
    return response.data.data;
}

/** Download the generated advance form as a PDF. */
export async function downloadCashAdvanceForm(
    id: string,
    advanceNumber?: string | null
) {
    await downloadPdf(
        `/api/cash-advance-request/${id}/form`,
        advanceNumber || "cash-advance-form"
    );
}
// HR Cash Advances (payment_status based)
export async function fetchHRCashAdvances(query: {
    status?: string;
    search?: string;
    page?: number;
    per_page?: number;
} = {}) {
    const params = new URLSearchParams();
    if (query.status && query.status !== "all") {
        params.set("status", query.status);
    }
    if (query.search) {
        params.set("search", query.search);
    }
    if (query.page) {
        params.set("page", String(query.page));
    }
    if (query.per_page) {
        params.set("per_page", String(query.per_page));
    }
    const response = await api.get(`/api/cash-advances?${params.toString()}`);
    return response.data.data;
}

export async function fetchHRCashAdvance(id: string) {
    const response = await api.get(`/api/cash-advances/${id}`);
    return response.data.data;
}
