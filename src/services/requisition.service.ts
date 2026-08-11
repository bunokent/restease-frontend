import type { AxiosError } from "axios";
import { api } from "@/lib/axios";
import type {
    CreateRequest,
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

// In requisition.service.ts
export const fetchItemDetails = (itemId: string) => {
    return api.get(`/api/requisition/request/items/${itemId}/details`);
};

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