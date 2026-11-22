import { api } from "@/lib/axios";
import { AxiosError } from "axios";
import type { 
    Client, 
    CreateClientRequest, 
    ServicePackage, 
    PaymentInvoice,
    ConsolidatedPaymentInvoice,
    UpdateClientRequest, 
    CreatePaymentInvoiceRequest,
    ProcessPaymentRequest,
    ProcessPaymentResponse,
    InvoiceSummary, 
    AddPackageRequest,
    UpdateClientPackageRequest,
    ApiResponse,
    TransferPackagePayload,
    TransferPackageResponse,
} from "@/types/plan.type";

export const fetchServicePackages = async (): Promise<ServicePackage[]> => {
    try {
        const response = await api.get<ApiResponse<ServicePackage[]>>("/api/plan/packages");
        return response.data.data;
    } catch (error) {
        throw error as AxiosError;
    }
};

// ============= CLIENTS =============
export const fetchClients = async (params: string) => {
  try {
    const response = await api.get(`/api/plan/client/s${params}`)
    if (response.status === 200) {
      return response.data.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchClientById = async (id: string): Promise<Client> => {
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
    id: string,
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
    id: string,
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

export const addPackage = async (clientId: string, data: AddPackageRequest): Promise<any> => {
  try {
    const response = await api.post<ApiResponse<any>>(
      `/api/plan/client/${clientId}/add-package`,
      data
    )
    if (response.status === 201 || response.status === 200) {
      return response.data.data
    }
    throw new Error("Failed to add package")
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateClientPackage = async (
    id: number,
    data: Partial<UpdateClientPackageRequest>
): Promise<Client> => {
    try {
        const response = await api.patch(
            `/api/plan/client/package/${id}/update`, 
            data
        );
        return response.data.data;
    } catch (error) {
        throw error as AxiosError;
    }
};


export const transferClientPackage = async (
  clientId: string,
  packageId: number,
  payload: TransferPackagePayload
): Promise<TransferPackageResponse> => {
  try {
    const response = await api.post<TransferPackageResponse>(
      `/api/plan/client/${clientId}/packages/${packageId}/transfer`,
      payload
    )
    return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const downloadTransferForm = async (
  clientId: string,
  packageId: number
): Promise<Blob> => {
  try {
    const response = await api.get(
      `/api/plan/client/${clientId}/package/${packageId}/transfer-form`,
      { responseType: "blob" }
    )
    return response.data as Blob
  } catch (error) {
    throw error as AxiosError
  }
}

export const downloadPackageCertificate = async (
  clientId: string,
  packageId: number
): Promise<Blob> => {
  try {
    const response = await api.get(
      `/api/plan/client/${clientId}/package/${packageId}/certificate`,
      { responseType: "blob" }
    )
    return response.data as Blob
  } catch (error: any) {
    // Axios error on 4xx/5xx with responseType blob: error.response.data is a Blob.
    if (error?.response?.data instanceof Blob) {
      const text = await error.response.data.text()
      try {
        const json = JSON.parse(text)
        throw new Error(json.message || json.debug || "Failed to generate certificate")
      } catch {
        throw new Error(text || "Failed to generate certificate")
      }
    }
    throw error as AxiosError
  }
}

// ============ PAYMENT INVOICES ============
export const createPaymentInvoice = async (data: CreatePaymentInvoiceRequest): Promise<PaymentInvoice> => {
    try {
        const response = await api.post(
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


export const fetchConsolidatedInvoices = async (
    clientPackageDetailId: number
): Promise<ConsolidatedPaymentInvoice[]> => {
    try {
        const response = await api.get<ApiResponse<ConsolidatedPaymentInvoice[]>>(
            `/api/plan/client/consolidated-invoices/${clientPackageDetailId}`
        );
        if (response.status === 200) {
            return response.data.data;
        }
        throw new Error("Failed to fetch consolidated invoices");
    } catch (error) {
        throw error as AxiosError;
    }
};

export const processPayment = async (id: number, data: ProcessPaymentRequest): Promise<ProcessPaymentResponse> => {
    try {
        const response = await api.post<ApiResponse<ProcessPaymentResponse>>(
            `/api/plan/client/payment-invoices/${id}/process-payment`,
            data
        );
        if (response.status === 200) {
            return response.data.data;
        }
        throw new Error("Failed to process payment");
    } catch (error) {
        throw error as AxiosError;
    }
};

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