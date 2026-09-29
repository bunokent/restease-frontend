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
    const response = await api.post<TransportResponse>(
      `/api/rider/${id}/hand-over`,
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
export const fetchMyTrips = async () => {
  try {
    const response = await api.get<TransportListResponse>("/api/rider/my-trips")
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}
