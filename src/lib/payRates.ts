import { parseISO } from "date-fns"
import type { PayRate } from "@/types/hris.type.ts"

export type RateStatus = "active" | "scheduled" | "expired"

/**
 * A rate's status relative to a reference window. When a month/year is chosen,
 * the window is that period (so the badge reflects the period being viewed);
 * otherwise it falls back to today.
 */
export function rateStatus(
  payRate: PayRate,
  month?: string,
  year?: string
): RateStatus {
  const from = payRate.effective_from
  const to = payRate.effective_to

  if (year || month) {
    const referenceYear = year || String(new Date().getFullYear())
    const mm = month ? String(Number(month)).padStart(2, "0") : null
    const periodStart = mm
      ? `${referenceYear}-${mm}-01`
      : `${referenceYear}-01-01`
    const periodEnd = mm
      ? `${referenceYear}-${mm}-31`
      : `${referenceYear}-12-31`

    if (from > periodEnd) return "scheduled"
    if (to !== null && to < periodStart) return "expired"

    return "active"
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const fromDate = parseISO(from)

  if (fromDate > today) return "scheduled"
  if (to && parseISO(to) < today) return "expired"

  return "active"
}
