import type { AxiosError } from "axios";
import { api } from "@/lib/axios";
import type {
    CreateJobRequest,
    UpdateJobRequest,
    JobRequest,
    JobRequestPagination,
    FulfillJobRequestPayload,
    UpdateRequestItemPayload,
    AddRequestItemPayload,
    CancelRequestItemPayload,
    CashDisbursementRequest,
    CashReimbursementRequest,
    CashRequestListResponse,
    CashRequestPagination,
    CreateCashDisbursementRequest,
    CreateCashReimbursementRequest,
    ReleaseCashDisbursementPayload,
    ReleaseCashReimbursementPayload,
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

export const fetchJobTypes = async () => {
    try {
        const response = await api.get("/api/job-request/types");

        if (response.status === 200) {
            return response.data.data;
        }
    } catch (error) {
        throw error as AxiosError;
    }
};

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

export async function fulfillJobRequest(
    id: string,
    payload: FulfillJobRequestPayload
) {
    const response = await api.patch<{ data: JobRequest }>(
        `/api/job-request/${id}/fulfill`,
        payload
    );
    return response.data.data;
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