import type { Invoice } from "@/types/purchasing.type"

/**
 * The status an invoice displays. Beyond its own payment status, an invoice that
 * has been grouped into a payment batch reads as "batched", and one whose batch
 * is already being paid down reads as "payment_in_progress".
 */
export type InvoiceDisplayStatus =
  | "pending"
  | "ongoing"
  | "paid"
  | "batched"
  | "payment_in_progress"

/**
 * Derive the display status for an invoice. A settled invoice always reads as
 * "paid"; otherwise a batched invoice reflects its batch (partially paid ->
 * "payment_in_progress", anything else -> "batched").
 */
export function invoiceDisplayStatus(
  invoice?: Invoice | null
): InvoiceDisplayStatus {
  if (!invoice) return "pending"

  const status = (invoice.payment_status ?? "pending").toLowerCase()

  // A settled invoice stays settled regardless of its batch.
  if (status === "paid") return "paid"

  if (invoice.payment_batch_id) {
    return invoice.payment_batch?.status === "partially_paid"
      ? "payment_in_progress"
      : "batched"
  }

  return (status || "pending") as InvoiceDisplayStatus
}

const LABELS: Record<string, string> = {
  pending: "Pending",
  ongoing: "Ongoing",
  paid: "Paid",
  batched: "Batched",
  payment_in_progress: "Payment in Progress",
}

export function invoiceStatusLabel(status: string): string {
  return LABELS[status] ?? status
}

const CLASSES: Record<string, string> = {
  paid: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  ongoing:
    "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
  pending:
    "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  batched:
    "border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-400",
  payment_in_progress:
    "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
}

export function invoiceStatusClass(status: string): string {
  return (
    CLASSES[status] ?? "border-muted-foreground/20 bg-muted text-muted-foreground"
  )
}
