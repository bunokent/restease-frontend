// services/plan.service.ts

import { api } from "@/lib/axios";
import { AxiosError } from "axios";
import type { 
    Client, 
    CreateClientRequest, 
    ServicePackage, 
    PaymentInvoice,
    UpdateClientRequest, 
    CreatePaymentInvoiceRequest,
    ProcessPaymentRequest,
    InvoiceSummary, 
    ApiResponse 
} from "@/types/plan.type";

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

// ============ PAYMENT INVOICES ============

/**
 * Create a payment invoice (this creates the invoice only, payment is separate)
 * POST /api/plan/payment-invoices/create
 */
export const createPaymentInvoice = async (data: CreatePaymentInvoiceRequest): Promise<PaymentInvoice> => {
    try {
        const response = await api.post<ApiResponse<{ payment_invoice: PaymentInvoice }>>(
            "/api/plan/client/payment-invoices/create",
            data
        );
        if (response.status === 201) {
            return response.data.data.payment_invoice;
        }
        throw new Error("Failed to create payment invoice");
    } catch (error) {
        throw error as AxiosError;
    }
};

/**
 * Get all invoices for a specific client package detail
 * GET /api/plan/payment-invoices/{clientPackageDetailId}
 */
export const fetchPaymentInvoices = async (clientPackageDetailId: number): Promise<PaymentInvoice[]> => {
    try {
        const response = await api.get<ApiResponse<PaymentInvoice[]>>(
            `/api/plan/client/payment-invoices/${clientPackageDetailId}`
        );
        if (response.status === 200) {
            return response.data.data;
        }
        throw new Error("Failed to fetch payment invoices");
    } catch (error) {
        throw error as AxiosError;
    }
};

/**
 * Get a single payment invoice by ID
 * GET /api/plan/payment-invoices/show/{id}
 */
export const fetchPaymentInvoice = async (id: number): Promise<PaymentInvoice> => {
    try {
        const response = await api.get<ApiResponse<PaymentInvoice>>(`/api/plan/client/payment-invoices/show/${id}`);
        if (response.status === 200) {
            return response.data.data;
        }
        throw new Error("Failed to fetch payment invoice");
    } catch (error) {
        throw error as AxiosError;
    }
};

/**
 * Process a payment for an invoice
 * POST /api/plan/payment-invoices/{id}/process-payment
 */
export const processPayment = async (id: number, data: ProcessPaymentRequest): Promise<PaymentInvoice> => {
    try {
        const response = await api.post<ApiResponse<{ payment_invoice: PaymentInvoice }>>(
            `/api/plan/client/payment-invoices/${id}/process-payment`,
            data
        );
        if (response.status === 200) {
            return response.data.data.payment_invoice;
        }
        throw new Error("Failed to process payment");
    } catch (error) {
        throw error as AxiosError;
    }
};

/**
 * Get all overdue invoices
 * GET /api/plan/payment-invoices/overdue
 */
export const fetchOverdueInvoices = async (): Promise<{ total_overdue: number; invoices: PaymentInvoice[] }> => {
    try {
        const response = await api.get<ApiResponse<{ total_overdue: number; invoices: PaymentInvoice[] }>>(
            "/api/plan/client/payment-invoices/overdue"
        );
        if (response.status === 200) {
            return response.data.data;
        }
        throw new Error("Failed to fetch overdue invoices");
    } catch (error) {
        throw error as AxiosError;
    }
};

/**
 * Get invoice summary for a client
 * GET /api/plan/payment-invoices/summary/{clientId}
 */
export const fetchInvoiceSummary = async (clientId: number): Promise<InvoiceSummary> => {
    try {
        const response = await api.get<ApiResponse<{ summary: InvoiceSummary }>>(
            `/api/plan/client/payment-invoices/summary/${clientId}`
        );
        if (response.status === 200) {
            return response.data.data.summary;
        }
        throw new Error("Failed to fetch invoice summary");
    } catch (error) {
        throw error as AxiosError;
    }
};