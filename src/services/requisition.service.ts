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