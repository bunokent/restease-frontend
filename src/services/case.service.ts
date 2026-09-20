import type { AxiosError } from "axios";
import { api } from "@/lib/axios";
import type {
    FuneralCase,
    CreateFuneralCaseRequest,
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

export const createFuneralCase = async (
    clientId: number,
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