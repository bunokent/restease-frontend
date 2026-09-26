import type { AxiosError } from "axios";
import { api } from "@/lib/axios";
import type {
    FuneralCase,
    CreateFuneralCaseRequest,
    ApproveFuneralCasePayload
} from "@/types/case.type";

/**
 *  =============== GET =======================
 */

export const fetchCases = async () => {
    try {
        const response = await api.get('/api/case');

        if (response.status === 200) {
            return response.data;
        }
        return [];
    } catch (error) {
        throw error as AxiosError;
    }
};

/**
 *  =============== POST =======================
 */

// Existing client path: POST /api/case/store/${clientId}
export const createFuneralCase = async (
    clientId: string,
    payload: CreateFuneralCaseRequest,
): Promise<{
    data: FuneralCase
    message: string 
} | null > => {
    try {
        const response = await api.post(`/api/case/store/${clientId}`, payload,);

        if (response.status === 201) {
            return response.data;
        }

        return null
    } catch (error) {
        throw error as AxiosError;
    }
};

// Inline client path: POST /api/case/store/new-client (no client bound)
export const createFuneralCaseWithNewClient = async (
    payload: CreateFuneralCaseRequest,
) => {
    const { data } = await api.post(`/api/case/store/new-client`, payload)
    return data
}

export const approveFuneralCase = async (
    caseId: string,
    payload: ApproveFuneralCasePayload,
): Promise<{ data: FuneralCase; message: string } | null> => {
    try {
        const response = await api.post(`/api/case/${caseId}/approve`, payload)
        return response.status === 200 || response.status === 201
            ? response.data
            : null
    } catch (error) {
        throw error as AxiosError
    }
}