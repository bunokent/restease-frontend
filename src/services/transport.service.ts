// services/transport.service.ts
import type { AxiosError } from "axios"
import { api } from "@/lib/axios.ts"
import type {
  DispatchBoardResponse,
  DispatchRequestPayload,
  FailDeliveryPayload,
  HandOverPayload,
  RiderListResponse,
  TransportListResponse,
  TransportResponse,
} from "@/types/transport.type.ts"

/* ─────────────────────────────────────────────
   Dispatch board — PC view
   ───────────────────────────────────────────── */

/**
 * Fetch requests that are ready or awaiting dispatch.
 * Returns each request with `dispatchable`, `dispatch_reason`, and `stock_check`.
 */
export const fetchDispatchBoard = async () => {
  try {
    const response = await api.get<DispatchBoardResponse>(
      "/api/transports/dispatch-board"
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * List employees eligible to be assigned as riders.
 */
export const fetchRiders = async () => {
  try {
    const response = await api.get<RiderListResponse>("/api/transports/riders")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * PC dispatches a request — creates a transport and assigns a rider.
 */
export const dispatchRequest = async (
  requestId: string,
  data: DispatchRequestPayload
) => {
  try {
    const response = await api.post<TransportResponse>(
      `/api/transports/dispatch/${requestId}`,
      data
    )

    if (response.status === 201 || response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/* ─────────────────────────────────────────────
   Rider view
   ───────────────────────────────────────────── */

/**
 * Rider's assigned trips (active + recently delivered).
 * Note: temporarily accepts rider_id — will switch to auth-only later.
 */
// export const fetchMyTrips = async (riderId?: string) => {
//   try {
//     const response = await api.get<TransportListResponse>(
//       "/api/rider/my-trips",
//       {
//         params: riderId ? { rider_id: riderId } : undefined,
//       }
//     )

//     if (response.status === 200) {
//       return response.data
//     }
//   } catch (error) {
//     throw error as AxiosError
//   }
// }

/**
 * Rider confirms pick-up from the PC.
 * assigned → picked_up
 */
export const pickUpTransport = async (id: number | string) => {
  try {
    const response = await api.post<TransportResponse>(
      `/api/rider/${id}/pick-up`
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Rider starts transit.
 * picked_up → in_transit
 */
export const startTransit = async (id: number | string) => {
  try {
    const response = await api.post<TransportResponse>(
      `/api/rider/${id}/start-transit`
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Rider hands over items to the employee.
 * in_transit → delivered
 */
export const handOverTransport = async (
  id: number | string,
  data: HandOverPayload
) => {
  try {
    const formData = new FormData()
    formData.append("received_by_name", data.received_by_name)
    if (data.rider_notes) {
      formData.append("rider_notes", data.rider_notes)
    }
    if (data.proof_of_delivery) {
      formData.append("proof_of_delivery", data.proof_of_delivery)
    }
    if (data.receiver_photo) {
      formData.append("receiver_photo", data.receiver_photo)
    }

    const response = await api.post<TransportResponse>(
      `/api/rider/${id}/hand-over`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Rider reports that delivery failed.
 * assigned | picked_up | in_transit → failed
 */
export const failTransport = async (
  id: number | string,
  data: FailDeliveryPayload
) => {
  try {
    const response = await api.post<TransportResponse>(
      `/api/rider/${id}/fail`,
      data
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/* ─────────────────────────────────────────────
   Employee confirmation
   ───────────────────────────────────────────── */

/**
 * Employee confirms receipt of the delivery.
 * delivered → completed (also marks parent request completed)
 */
export const confirmReceipt = async (id: number | string) => {
  try {
    const response = await api.post<TransportResponse>(
      `/api/transports/${id}/confirm-receipt`
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Fetch the current user's trips.
 */
export const fetchMyTrips = async (
  riderId?: string,
  scope: "active" | "history" = "active"
) => {
  try {
    const response = await api.get<TransportListResponse>(
      "/api/rider/my-trips",
      { params: { rider_id: riderId, scope } }
    )
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const downloadTransportReceipt = async (
  id: number | string,
  transportNumber: string
) => {
  const response = await api.get(`/api/transports/${id}/receipt`, {
    responseType: "blob",
  })

  // Trigger download
  const blob = new Blob([response.data], { type: "application/pdf" })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `${transportNumber}.pdf`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

/* ─────────────────────────────────────────────
   Transport list — PC view
   ───────────────────────────────────────────── */
export interface TransportListMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
  from: number | null
  to: number | null
}

// export interface TransportListResponse {
//   data: {
//     transports: Transport[]
//     meta: TransportListMeta
//   }
//   message: string
// }

export const fetchTransports = async (filters?: {
  status?: string
  rider_id?: string
  search?: string
  page?: number
  limit?: number
}) => {
  const response = await api.get<TransportListResponse>("/api/transports", {
    params: filters,
  })
  return response.data
}

export const fetchTransportById = async (id: number | string) => {
  const response = await api.get<TransportResponse>(`/api/transports/${id}`)
  return response.data
}

export const uploadAcknowledgementReceipt = async (
  id: number | string,
  file: File
) => {
  const formData = new FormData()
  formData.append("acknowledgement_receipt", file)

  const response = await api.post<TransportResponse>(
    `/api/transports/${id}/acknowledgement-receipt`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  )
  return response.data
}
export const downloadProofOfDelivery = async (
  id: string,
  transportNumber: string
) => {
  const response = await api.get(`/api/transports/${id}/proof-of-delivery`, {
    responseType: "blob",
  })

  const headerType = response.headers["content-type"]
  const contentType = typeof headerType === "string" ? headerType : "image/jpeg"

  const blob = new Blob([response.data], { type: contentType })

  const url = window.URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `${transportNumber}_proof_of_delivery`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

export const downloadAcknowledgementReceipt = async (
  id: string,
  transportNumber: string
) => {
  const response = await api.get(
    `/api/transports/${id}/acknowledgement-receipt`,
    {
      responseType: "blob",
    }
  )

  const headerType = response.headers["content-type"]
  const contentType =
    typeof headerType === "string" ? headerType : "application/pdf"

  const blob = new Blob([response.data], { type: contentType })

  const url = window.URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `${transportNumber}_acknowledgement_receipt.pdf`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}
