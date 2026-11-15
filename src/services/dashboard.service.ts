import type { AxiosError } from "axios"
import { api } from "@/lib/axios.ts"

/** All funeral cases for the Case Volume Trend chart — no pagination limit. */
export const fetchCaseTrend = async (): Promise<any[]> => {
  try {
    const response = await api.get("/api/dashboard/case-trend")

    if (response.status === 200) {
      return response.data?.data ?? response.data ?? []
    }
    return []
  } catch (error) {
    throw error as AxiosError
  }
}

/** Financial distribution stats — Disbursed, POs, Payroll totals. */
export const fetchFinancialStats = async (): Promise<{
  disbursed: number
  pos: number
  payroll: number
}> => {
  try {
    const response = await api.get("/api/dashboard/financial-stats")

    if (response.status === 200) {
      const data = response.data?.data ?? response.data ?? {}
      return {
        disbursed: Number(data.disbursed ?? 0),
        pos: Number(data.pos ?? 0),
        payroll: Number(data.payroll ?? 0),
      }
    }
    return { disbursed: 0, pos: 0, payroll: 0 }
  } catch (error) {
    throw error as AxiosError
  }
}
