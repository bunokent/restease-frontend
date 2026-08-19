// services/plan.service.ts

import { api } from "@/lib/axios";
import { AxiosError } from "axios";
import type { Client, CreateClientRequest, ServicePackage, UpdateClientRequest, ApiResponse } from "@/types/plan.type";

// ============= SERVICE PACKAGE ENDPOINTS =============
export const fetchServicePackages = async (): Promise<ServicePackage[]> => {
    try {
        const response = await api.get<ApiResponse<ServicePackage[]>>("/api/plan/service-package");
        return response.data.data;
    } catch (error) {
        throw error as AxiosError;
    }
};

// ============= CLIENT PACKAGE ENDPOINTS =============
export const fetchClients = async (): Promise<Client[]> => {
    try {
        const response = await api.get<ApiResponse<Client[]>>("/api/plan/client/s");
        return response.data.data;
    } catch (error) {
        throw error as AxiosError;
    }
};

export const fetchClientById = async (id: number): Promise<Client> => {
    try {
        const response = await api.get<ApiResponse<Client>>(`/api/plan/client/${id}`);
        return response.data.data;
    } catch (error) {
        throw error as AxiosError;
    }
};

export const createClient = async (data: CreateClientRequest): Promise<Client> => {
    try {
        const response = await api.post<ApiResponse<{ client: Client }>>("/api/plan/client/create", data);
        return response.data.data.client;
    } catch (error) {
        throw error as AxiosError;
    }
};

export const updateClient = async (
    id: number,
    data: Partial<UpdateClientRequest>
): Promise<Client> => {
    try {
        const response = await api.patch<ApiResponse<{ client: Client }>>(
            `/api/plan/client/${id}/update`, 
            data
        );
        return response.data.data.client;
    } catch (error) {
        throw error as AxiosError;
    }
};

export const updateClientStatus = async (
    id: number,
    status: 'active' | 'inactive'
): Promise<Client> => {
    try {
        const response = await api.patch<ApiResponse<{ client: Client }>>(
            `/api/plan/client/${id}/${status}`,
            { status }
        );
        return response.data.data.client;
    } catch (error) {
        throw error as AxiosError;
    }
};