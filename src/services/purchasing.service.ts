import { type AxiosError } from "axios"
import { api } from "@/lib/axios.ts"
import type {
  SupplierRequest,
  Supplier,
  CreateSupplierItemRequest,
  SupplierItem,
  UpdateSupplierItemRequest,
  CreatePurchaseOrderRequest,
  UpdatePurchaseOrderRequest,
  CreateDeliveryRequest,
  Request,
  ConvertoToPORequest,
  CreatePORequest,
  PurchaseOrder,
  UpdateDeliveryRequest,
  CreateReturnSlipRequest,
  UpdateReturnSlipRequest,
  CreateReturnDeliveryRequest,
  UpdateReturnDeliveryRequest,
  CreateRefundRequest,
  UpdateRefundRequest,
  ReturnSlip,
  RecordPurchasePaymentRequest,
  CreatePaymentBatchRequest,
  CreatePurchaseOrderDisbursementRequest,
  RecordPurchaseOrderPaymentRequest,
  RecordInvoiceRequest,
  RecordInvoicePaymentRequest,
} from "@/types/purchasing.type.ts"

// **********************************  SUPPLIERS ********************************

export const fetchSuppliers = async (params?: {
  search?: string
  status?: string
  page?: string | number
}) => {
  try {
    const response = await api.get("/api/suppliers", {
      params: {
        search: params?.search ?? "",
        status: params?.status ?? "all",
        page: params?.page ?? 1,
      },
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const createSupplier = async (
  data: SupplierRequest
): Promise<{
  data: Supplier
  message: string
} | null> => {
  try {
    const response = await api.post("api/suppliers/create", data)

    if (response.status === 201) {
      return response.data
    }
    return null
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateSupplier = async (
  id: string | null,
  data: SupplierRequest
): Promise<{
  data: Supplier
  message: string
} | null> => {
  if (id === null) return null
  try {
    const response = await api.patch(`api/suppliers/${id}/update`, data)

    if (response.status === 200) {
      return response.data
    }
    return null
  } catch (error) {
    throw error as AxiosError
  }
}

export const destroySupplier = async (id: Supplier["id"]) => {
  try {
    const response = await api.delete(`api/suppliers/${id}/`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchRemainingItems = async (id: string) => {
  try {
    const response = await api.get(`api/suppliers/${id}/get-remaining-items`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchSupplierItem = async (params: {
  id: string
  search: string
  page: string
}) => {
  try {
    const response = await api.get(`api/suppliers/${params.id}/items`, {
      params: { search: params.search, page: params.page },
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const createSupplierItem = async (
  id: string,
  data: CreateSupplierItemRequest
) => {
  try {
    const response = await api.post(`api/suppliers/${id}/items/create`, data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const destroySupplierItem = async (
  id: Supplier["id"],
  supplierItemId: SupplierItem["id"]
) => {
  try {
    const response = await api.delete(
      `api/suppliers/${id}/items/${supplierItemId}`
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateSupplierItemPrice = async (
  id: string,
  data: UpdateSupplierItemRequest
) => {
  try {
    console.log(data.supplier_item_id)
    const response = await api.patch(
      `api/suppliers/${id}/items/${data.supplier_item_id}`,
      data
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const bulkUpdateSupplierItemPrice = async (
  id: string,
  data: CreateSupplierItemRequest
) => {
  try {
    const response = await api.patch(`api/suppliers/${id}/items/update`, data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

// **********************************  PURCHASE REQUESTS ********************************

export const fetchPurchaseRequests = async ({
  status,
  page,
  search,
  year,
  month,
}: {
  status: Request["status"]
  page: string | number
  search: string | number
  year?: string
  month?: string
}) => {
  try {
    const response = await api.get("api/purchase-requests", {
      params: {
        status,
        page,
        search,
        year: year ?? "all",
        month: month ?? "all",
      },
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPurchaseRequest = async (id: string) => {
  try {
    const response = await api.get(`api/purchase-requests/${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPendingPurchaseRequest = async () => {
  try {
    const response = await api.get(`api/purchase-requests/pending`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPendingRequestCount = async () => {
  try {
    const response = await api.get(`api/purchase-requests/pending-count`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchConvertToPOIndex = async (id: string) => {
  try {
    const response = await api.get(
      `api/purchase-requests/convert-to-po?id=${id}`
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const convertToPO = async (data: ConvertoToPORequest) => {
  try {
    const response = await api.post(`api/purchase-requests/convert-to-po`, data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

// **********************************  PURCHASE ORDERS ********************************

export const fetchBulkCreatePO = async (params: string) => {
  try {
    const response = await api.get(
      `api/purchase-orders/bulk-create?ids=${params}`
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const createBulkPO = async (data: CreatePurchaseOrderRequest) => {
  try {
    const response = await api.post("api/purchase-orders/bulk-create", data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPO = async (id: string, page?: string | number) => {
  try {
    const response = await api.get(`api/purchase-orders/${id}`, {
      params: { page: page ?? "1" },
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/** Raise the manual fallback disbursement on an approved purchase order. */
export const createPurchaseOrderDisbursement = async (
  id: string,
  data: CreatePurchaseOrderDisbursementRequest,
  supportingDocument?: File | null
) => {
  try {
    const formData = new FormData()
    formData.append("purpose", data.purpose)
    formData.append("requested_amount", String(data.requested_amount))
    formData.append("required_disbursement_date", data.required_disbursement_date)
    if (data.remarks) formData.append("remarks", data.remarks)
    if (supportingDocument) {
      formData.append("supporting_document", supportingDocument)
    }

    const response = await api.post(
      `api/purchase-orders/${id}/disbursements`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    )

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchUpdatePO = async (id: string) => {
  try {
    const response = await api.get(`api/purchase-orders/${id}/update`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchAllPO = async ({
  status,
  page,
  search,
  per_page,
  year,
  month,
}: {
  status: PurchaseOrder["status"] | null
  page: string | null
  search: string | null
  per_page?: string | number
  year?: string
  month?: string
}) => {
  try {
    const response = await api.get("api/purchase-orders", {
      params: {
        status,
        page,
        search,
        ...(per_page ? { per_page } : {}),
        year: year ?? "all",
        month: month ?? "all",
      },
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchApprovedPO = async () => {
  try {
    const response = await api.get(`api/purchase-orders/approved`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchDraftPOs = async (id: string) => {
  try {
    const response = await api.get(`api/purchase-orders/draft?id=${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const destroyPO = async (id: string) => {
  try {
    const response = await api.delete(`api/purchase-orders/${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const updatePO = async (
  id: string,
  data: UpdatePurchaseOrderRequest
) => {
  try {
    const response = await api.patch(`api/purchase-orders/${id}`, data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const approvePO = async (
  id: string,
  data: { remarks: string | null }
) => {
  try {
    const response = await api.post(`api/purchase-orders/${id}/approve`, data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const declinePO = async (id: string, data: { reason: string }) => {
  try {
    const response = await api.post(`api/purchase-orders/${id}/decline`, data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const markAsPending = async (id: PurchaseOrder["id"]) => {
  try {
    const response = await api.patch(`api/purchase-orders/${id}/mark-pending`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Close a purchase-order line early (short fulfilment). `items` attributes the
 * quantity actually delivered to the requestors; omit it when nothing arrived.
 */
export const cancelRemainingPurchaseItem = async (
  purchaseOrderId: string,
  purchaseItemId: number,
  data: {
    items?: { request_item_id: number; quantity_received: number }[]
  } = {}
) => {
  try {
    const response = await api.post(
      `api/purchase-orders/${purchaseOrderId}/items/${purchaseItemId}/cancel-remaining`,
      data
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Cancel a whole purchase order that has not been delivered against yet. Every
 * linked request returns to the request pool. `cancelReason` is stored on the
 * order and shown in its details.
 */
export const cancelPO = async (
  id: PurchaseOrder["id"],
  cancelReason: string
) => {
  try {
    const response = await api.post(`api/purchase-orders/${id}/cancel`, {
      cancel_reason: cancelReason,
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const getReceipt = async (id: string) => {
  try {
    const response = await api.get(`api/purchase-orders/${id}/receipt`, {
      responseType: "blob",
    })

    const rawContentType = response.headers["content-type"]
    const contentType =
      typeof rawContentType === "string"
        ? rawContentType
        : "application/octet-stream"

    const blob = new Blob([response.data], { type: contentType })
    const url = URL.createObjectURL(blob)

    return { url, contentType }
  } catch (error) {
    throw error as AxiosError
  }
}

export const downloadPurchaseOrderPdf = async (
  id: string,
  poNumber: string
) => {
  try {
    const response = await api.get(`api/purchase-orders/${id}/pdf`, {
      responseType: "blob",
    })

    const blob = new Blob([response.data], { type: "application/pdf" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `${poNumber || "purchase-order"}.pdf`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  } catch (error) {
    throw error as AxiosError
  }
}

export const createPO = async (data: CreatePORequest) => {
  try {
    const response = await api.post("api/purchase-orders/create", data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchCreatePOIndex = async () => {
  try {
    const response = await api.get("api/purchase-orders/create")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const restockIndex = async () => {
  try {
    const response = await api.get("api/purchase-orders/restock")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const casketRestockIndex = async () => {
  try {
    const response = await api.get("api/purchase-orders/casket-restock")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchApprovedPOCount = async () => {
  try {
    const response = await api.get(
      "api/purchase-orders/status-count?status=approved"
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPendingPOCount = async () => {
  try {
    const response = await api.get(
      "api/purchase-orders/status-count?status=pending"
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

// **********************************  DELIVERIES ********************************

export const fetchDeliveryIndex = async ({
  dnSearch,
  page,
  year,
  month,
}: {
  dnSearch: string
  page: string | null
  year?: string
  month?: string
}) => {
  try {
    const response = await api.get("api/deliveries", {
      params: {
        "dn-search": dnSearch,
        page,
        year: year ?? "all",
        month: month ?? "all",
      },
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}
export const fetchDelivery = async (id: string | null) => {
  try {
    const response = await api.get(`api/deliveries/${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchCreateDeliveryIndex = async (id: string | null) => {
  try {
    const response = await api.get(`api/deliveries/create?id=${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const createDelivery = async (data: CreateDeliveryRequest) => {
  try {
    const response = await api.post("api/deliveries/create", data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchUpdateDeliveryIndex = async (id: string) => {
  try {
    const response = await api.get(`api/deliveries/${id}/update`)
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateDelivery = async (
  id: string,
  payload: UpdateDeliveryRequest
) => {
  try {
    const response = await api.patch(`api/deliveries/${id}`, payload)
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const createReturnDelivery = async (
  data: CreateReturnDeliveryRequest
) => {
  try {
    const response = await api.post("api/deliveries/return/create", data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchUpdateReturnDeliveryIndex = async (id: string) => {
  try {
    const response = await api.get(`api/deliveries/${id}/return/update`)
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateReturnDelivery = async (
  id: string,
  payload: UpdateReturnDeliveryRequest
) => {
  try {
    const response = await api.patch(
      `api/deliveries/${id}/return/update`,
      payload
    )
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchDeliveriesByPo = async (purchaseOrderId: string) => {
  try {
    const response = await api.get("api/deliveries/get-ids", {
      params: { "purchase-order-id": purchaseOrderId },
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchReturnSlips = async ({
  search,
  page,
  year,
  month,
}: {
  search: string
  page: string
  year?: string
  month?: string
}) => {
  try {
    const response = await api.get("api/return-slips", {
      params: { search, page, year: year ?? "all", month: month ?? "all" },
    })
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchReturnSlip = async (id: string) => {
  try {
    const response = await api.get(`api/return-slips/${id}`)
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const downloadReturnSlipPdf = async (
  id: string,
  returnNumber: string
) => {
  try {
    const response = await api.get(`api/return-slips/${id}/pdf`, {
      responseType: "blob",
    })

    const blob = new Blob([response.data], { type: "application/pdf" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `${returnNumber || "return-slip"}.pdf`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  } catch (error) {
    throw error as AxiosError
  }
}

export const createReturnSlipIndex = async (delivery_id: string) => {
  try {
    const response = await api.get("api/return-slips/create", {
      params: { delivery_id },
    })
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const createReturnSlip = async (data: CreateReturnSlipRequest) => {
  try {
    const response = await api.post("api/return-slips/create", data)
    if (response.status === 201) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateReturnSlipIndex = async (id: ReturnSlip["id"]) => {
  try {
    const response = await api.get(`api/return-slips/${id}/update`)
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateReturnSlip = async (
  id: string,
  data: UpdateReturnSlipRequest
) => {
  try {
    const response = await api.patch(`api/return-slips/${id}`, data)
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

/** Builds the multipart body for a refund (receipt file + line items). */
const buildRefundFormData = (data: CreateRefundRequest | UpdateRefundRequest) => {
  const formData = new FormData()
  formData.append("receipt_number", data.receipt_number)
  if (data.refunded_at) {
    formData.append("refunded_at", data.refunded_at)
  }
  data.refund_items.forEach((item, index) => {
    formData.append(`refund_items[${index}][return_item_id]`, item.return_item_id)
    formData.append(`refund_items[${index}][refunded_amount]`, String(item.refunded_amount))
  })
  if (data.receipt_file) {
    formData.append("receipt_file", data.receipt_file)
  }
  return formData
}

export const createReturnSlipRefund = async (
  id: string,
  data: CreateRefundRequest
) => {
  try {
    const response = await api.post(
      `api/return-slips/${id}/refund/create`,
      buildRefundFormData(data),
      { headers: { "Content-Type": "multipart/form-data" } }
    )
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateReturnSlipRefund = async (
  id: string,
  data: UpdateRefundRequest
) => {
  try {
    // PHP only parses multipart bodies on POST, so spoof PATCH.
    const formData = buildRefundFormData(data)
    formData.append("_method", "PATCH")

    const response = await api.post(
      `api/return-slips/${id}/refund/update`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    )
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPendingDeliveriesReturnCount = async () => {
  try {
    const response = await api.get("api/deliveries/pending-returns-count")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/** Number of return slips that still have items awaiting resolution. */
export const fetchProcessingReturnsCount = async () => {
  try {
    const response = await api.get("api/return-slips/processing-count")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPurchasePayments = async (params?: {
  payment_terms?: string
  search?: string
  page?: string | number
  year?: string
  month?: string
}) => {
  try {
    const response = await api.get("api/purchase-payments", {
      params: {
        payment_terms: params?.payment_terms ?? "on_purchase",
        search: params?.search ?? "",
        page: params?.page ?? 1,
        year: params?.year ?? "all",
        month: params?.month ?? "all",
      },
    })
    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const recordPurchasePayment = async (
  id: string,
  data: RecordPurchasePaymentRequest
) => {
  try {
    const response = await api.post(
      `api/purchase-orders/${id}/record-payment`,
      data
    )
    if (response.status === 201 || response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/** The order, supplier and delivered quantities for the record-payment form. */
export const fetchPurchasePaymentForm = async (id: string) => {
  try {
    const response = await api.get(`api/purchase-orders/${id}/payment-form`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/** Record an itemised pay-on-purchase payment (multipart — includes receipt). */
export const recordPurchaseOrderPayment = async (
  id: string,
  data: RecordPurchaseOrderPaymentRequest
) => {
  try {
    const formData = new FormData()
    formData.append("paid_at", data.paid_at)
    formData.append("receipt_number", data.receipt_number)
    formData.append("receipt_file", data.receipt_file)
    if (data.reference_number) {
      formData.append("reference_number", data.reference_number)
    }
    if (data.notes) {
      formData.append("notes", data.notes)
    }
    data.lines.forEach((line, index) => {
      formData.append(`lines[${index}][purchase_item_id]`, String(line.purchase_item_id))
      formData.append(`lines[${index}][quantity]`, String(line.quantity))
      formData.append(`lines[${index}][unit_cost]`, String(line.unit_cost))
    })

    const response = await api.post(
      `api/purchase-orders/${id}/record-payment`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    )

    if (response.status === 201 || response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

// **********************************  PAYMENT CYCLES ********************************

export const fetchSupplierNames = async () => {
  try {
    const response = await api.get("api/suppliers/names")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPaymentBatches = async (params?: {
  search?: string
  status?: string
  page?: string | number
}) => {
  try {
    const response = await api.get("api/payment-batches", {
      params: {
        search: params?.search ?? "",
        status: params?.status ?? "all",
        page: params?.page ?? 1,
      },
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchUnbatchedNet = async (params?: {
  search?: string
  page?: string | number
}) => {
  try {
    const response = await api.get("api/payment-batches/unbatched", {
      params: {
        search: params?.search ?? "",
        page: params?.page ?? 1,
      },
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const createPaymentBatch = async (data: CreatePaymentBatchRequest) => {
  try {
    const response = await api.post("api/payment-batches/create", data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPaymentBatch = async (id: string) => {
  try {
    const response = await api.get(`api/payment-batches/${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

// **********************************  NET 15 INVOICES ********************************

export const fetchNetDeliveries = async (params?: {
  search?: string
  filter?: string
  page?: string | number
}) => {
  try {
    const response = await api.get("api/net-15/deliveries", {
      params: {
        search: params?.search ?? "",
        filter: params?.filter ?? "all",
        page: params?.page ?? 1,
      },
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchInvoiceForm = async (deliveryId: string) => {
  try {
    const response = await api.get(
      `api/net-15/deliveries/${deliveryId}/invoice-form`
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const recordInvoice = async (
  deliveryId: string,
  data: RecordInvoiceRequest
) => {
  const formData = new FormData()
  formData.append("invoice_number", data.invoice_number)
  formData.append("shipping_cost", String(data.shipping_cost))

  if (data.invoice_file) {
    formData.append("invoice_file", data.invoice_file)
  }

  try {
    const response = await api.post(
      `api/net-15/deliveries/${deliveryId}/invoice`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    )

    if (response.status === 201 || response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchInvoice = async (id: string) => {
  try {
    const response = await api.get(`api/net-15/invoices/${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const recordBatchPayment = async (
  id: string,
  data: RecordPurchasePaymentRequest
) => {
  const formData = new FormData()
  formData.append("amount_paid", String(data.amount_paid))
  formData.append("payment_method", data.payment_method)
  formData.append("receipt_number", data.receipt_number)
  formData.append("paid_at", data.paid_at)

  if (data.reference_number) {
    formData.append("reference_number", data.reference_number)
  }

  if (data.bank_name) {
    formData.append("bank_name", data.bank_name)
  }

  if (data.check_number) {
    formData.append("check_number", data.check_number)
  }

  if (data.check_date) {
    formData.append("check_date", data.check_date)
  }

  if (data.notes) {
    formData.append("notes", data.notes)
  }

  if (data.receipt_file) {
    formData.append("receipt_file", data.receipt_file)
  }

  try {
    const response = await api.post(
      `api/payment-batches/${id}/record-payment`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    )

    if (response.status === 201 || response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/** Record a payment against a net 15 invoice with receipt file. */
export const recordInvoicePayment = async (
  invoiceId: string,
  data: RecordInvoicePaymentRequest
) => {
  const formData = new FormData()
  formData.append("amount_paid", String(data.amount_paid))
  formData.append("paid_at", data.paid_at)

  if (data.reference_number) {
    formData.append("reference_number", data.reference_number)
  }

  if (data.notes) {
    formData.append("notes", data.notes)
  }

  if (data.receipt_file) {
    formData.append("receipt_file", data.receipt_file)
  }

  try {
    const response = await api.post(
      `api/net-15/invoices/${invoiceId}/payments`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    )

    if (response.status === 201 || response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/** Total amount actually disbursed across all completed disbursement requests. */
export const fetchTotalDisbursed = async (): Promise<number> => {
  try {
    const response = await api.get("api/cash-disbursement-request/stats/total-disbursed")
    if (response.status === 200) {
      return Number(response.data?.data?.total_amount ?? response.data?.total_amount ?? 0)
    }
    return 0
  } catch (error) {
    throw error as AxiosError
  }
}

