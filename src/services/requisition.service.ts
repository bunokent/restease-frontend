import type { AxiosError } from "axios";
import { api } from "@/lib/axios";
import type {
    CreateRequest,
    CreateJobRequest,
    UpdateJobRequest,
    UpdateRequestItemPayload,
    AddRequestItemPayload,
    CancelRequestItemPayload,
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

export const createRequest = async ( data: CreateRequest ) => {
    try {
        const response = await api.post(
            "/api/item-request/create",
            data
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
    requestItemId: number | string,
    payload: UpdateRequestItemPayload
) {
    const response = await api.put(`/api/item-request/update/${requestItemId}`, payload);
    return response.data;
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