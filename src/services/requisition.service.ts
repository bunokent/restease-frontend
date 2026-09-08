import type { AxiosError } from "axios";
import { api } from "@/lib/axios";
import type {
    CreateRequest,
    CreateJobRequest,
    JobRequest,
} from "@/types/requisition.type";

export const fetchItems = async () => {
    try {
        const response = await api.get("/api/requisition/request");

        if (response.status === 200) {
            return response.data;
        }
    } catch (error) {
        throw error as AxiosError;
    }
};

export const fetchItemDetails =  (itemId: string) => {
    return api.get(`/api/requisition/request/items/${itemId}/details`);
};

export const fetchUserRequests = async (userId: string) => {
    try {
        const response = await api.get(`/api/requisition/request/get/${userId}`);
        if (response.status === 200) {
            return response.data;
        }
    } catch (error) {
        throw error as AxiosError;
    }
}

export const fetchUserRequest = async (requestId: string) => {
    try {
        const response = await api.get(`/api/requisition/request/${requestId}`);
        if (response.status === 200) {
            return response.data;
        }
    } catch (error) {
        throw error as AxiosError;
    }
}

export const createRequest = async (
    data: CreateRequest
) => {
    try {
        const response = await api.post(
            "/api/requisition/request/create",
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
        const response = await api.post(`/api/requisition/request/${requestId}/cancel`);

        if (response.status === 200) {
            return response.data;
        }
    } catch (error) {
        throw error as AxiosError;
    }
}

export async function updateRequest(payload: {
    request_id: string;
    items: Array<{
        item_detail_id?: string;
        item_id?: string;
        item_name?: string;
        item_type?: string;
        item_unit?: string;
        item_detail_description?: string;
        quantity: number;
        reason?: string | null;
        needed_at?: string | null;
    }>;
}) {
    const response = await api.put(`/api/requisition/request/update/${payload.request_id}`, payload);
    return response.data;
}


// Job Request Services
// Fetch all job types
export const fetchJobTypes = async () => {
    try {
        const response = await api.get("/api/request/job/types");

        if (response.status === 200) {
            return response.data.data; // Extract the data array
        }
    } catch (error) {
        throw error as AxiosError;
    }
};

// Create a new job request
export const createJobRequest = async (data: CreateJobRequest) => {
    try {
        const response = await api.post(
            "/api/request/job/create",
            data
        );

        if (response.status === 201) {
            return response.data.data; // Extract the created job request
        }
    } catch (error) {
        throw error as AxiosError;
    }
};

export async function fetchUserJobRequests(userId: string) {
    const response = await api.get(`/api/request/job/show/${userId}`);
    return response; 
}

export async function cancelJobRequest(id: string) {
    return api.patch(`/api/request/job/cancel/${id}`);
}

export async function updateJobRequest(id: string, data: Partial<JobRequest>) {
    return api.put(`/api/request/job/update/${id}`, data);
}