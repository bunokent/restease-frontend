import { useState } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import {
  AlertCircle,
  Banknote,
  CalendarDays,
  CreditCard,
  Download,
  Eye,
  FileText,
  Hash,
  Loader2,
  Pencil,
  RotateCcw,
  ShoppingCart,
  Tag,
  User,
  Wallet,
  XCircle,
} from "lucide-react"

import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog.tsx"

import {
  cancelCashDisbursementRequest,
  downloadCashDisbursementForm,
  resubmitCashDisbursementRequest,
} from "@/services/requisition.service.ts"
import type { CashDisbursementRequest } from "@/types/requisition.type.ts"

import DocumentPreviewDialog from "@/components/requisition/DocumentPreviewDialog.tsx"
import CashReturnForm from "@/components/requisition/cash/returns/CashReturnForm.tsx"
import CashRequestHistory from "@/components/requisition/cash/CashRequestHistory.tsx"
import {
  cashStatusStyle,
  dateTime,
  employeeName,
  money,
  paymentMethodLabel,
  shortDate,
} from "@/components/requisition/cash/constants"
import { cn } from "@/lib/utils"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  request: CashDisbursementRequest | null
  /** User id of the signed-in user — gates the owner-only actions. */
  currentUserId?: string | null
  /** Employee id of the signed-in user — marks their trail entries as "You". */
  currentEmployeeId?: string | null
  onChanged?: () => void
  /** Ask the parent to open the update / resubmit dialog for this request. */
  onEdit: (request: CashDisbursementRequest) => void
}

function extractErrorMessage(error: unknown): string {
  const axiosError = error as AxiosError<{
    message?: string
    errors?: Record<string, string[]>
  }>
  const data = axiosError.response?.data

  if (data?.errors) {
    const first = Object.values(data.errors)[0]?.[0]
    if (first) return first
  }

  return data?.message ?? "Something went wrong. Please try again."
}

/** One labelled row in the details list. */
function Row({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon?: React.ComponentType<{ className?: string }>
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <span className="flex shrink-0 items-center gap-2 text-xs font-medium text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {label}
      </span>
      <span className="min-w-0 truncate text-right text-sm font-medium text-foreground">
        {value}
      </span>
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
      {children}
    </h3>
  )
}

/**
 * The read-only window into a cash disbursement raised for a purchase order —
 * a desktop dialog mirroring the payroll-period disbursement view: full
 * details, the workflow trail, and the owner actions (download the form,
 * update / resubmit, cancel). An administrator, who does not own the request,
 * gets a link back to the purchase order instead of any action.
 */
const PurchaseOrderDisbursementViewDialog = ({
  open,
  onOpenChange,
  request,
  currentUserId,
  currentEmployeeId,
  onChanged,
  onEdit,
}: Props) => {
  const [loading, setLoading] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [openReturn, setOpenReturn] = useState(false)

  if (!request) {
    return null
  }

  const status = cashStatusStyle(request.status, "disbursement")
  const isOwner = !!currentUserId && request.employee?.user_id === currentUserId
  const isPending = request.status === "pending"
  const isReturned = request.status === "returned"
  const canCancel = isOwner && (isPending || isReturned)
  const canEdit = isOwner && (isPending || isReturned)
  const canDownloadForm = !!request.form_generated_at
  // Unused cash can be returned while the disbursement still has a returnable
  // balance — the balance minus anything already handed back awaiting receipt.
  const hasBalance =
    Number(request.returnable_balance ?? request.balance ?? 0) > 0

  const purchaseOrder = request.purchase_order ?? null

  const close = () => {
    if (!loading) onOpenChange(false)
  }

  async function run(action: () => Promise<unknown>, success: string) {
    setLoading(true)
    try {
      await action()
      toast.success(success)
      onChanged?.()
      onOpenChange(false)
    } catch (error) {
      toast.error(extractErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!loading) onOpenChange(next)
        }}
      >
        <DialogContent className="max-h-[92vh] gap-0 overflow-hidden p-0 sm:max-w-xl">
          {/* ── Hero header ─────────────────────────────────────── */}
          <div className="relative overflow-hidden border-b bg-gradient-to-br from-muted/60 via-background to-background px-6 pt-6 pb-5">
            <div
              aria-hidden
              className="pointer-events-none absolute -top-20 -right-16 h-44 w-44 rounded-full bg-primary opacity-20 blur-3xl"
            />

            <div className="relative flex items-start justify-between gap-4 pr-8">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Wallet className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <DialogTitle className="truncate text-base leading-tight font-semibold">
                    Cash Disbursement Request
                  </DialogTitle>
                  <DialogDescription className="mt-0.5 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                    {request.request_number}
                  </DialogDescription>
                </div>
              </div>

              <Badge
                variant="outline"
                className={cn(
                  "shrink-0 gap-1.5 rounded-full text-xs font-medium",
                  status.className
                )}
              >
                {status.label}
              </Badge>
            </div>

            {/* Amount hero */}
            <div className="relative mt-4 rounded-xl border bg-background/70 p-4">
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Requested amount
              </p>
              <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">
                {money(request.requested_amount)}
              </p>
              <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-muted-foreground">
                {request.purpose}
              </p>
            </div>
          </div>

          {/* ── Scrollable body ─────────────────────────────────── */}
          <div className="max-h-[46vh] min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5">
            {/* Correction callouts */}
            {isReturned && request.return_reason && (
              <div className="flex items-start gap-2.5 rounded-xl border border-orange-500/30 bg-orange-500/10 p-3">
                <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-orange-600 dark:text-orange-400" />
                <div>
                  <p className="text-xs font-semibold text-orange-700 dark:text-orange-300">
                    Returned for correction
                  </p>
                  <p className="mt-0.5 text-xs text-orange-700/90 dark:text-orange-300/90">
                    {request.return_reason}
                  </p>
                </div>
              </div>
            )}

            {request.status === "rejected" && request.rejection_reason && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                <div>
                  <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                    Rejected
                  </p>
                  <p className="mt-0.5 text-xs text-red-700/90 dark:text-red-300/90">
                    {request.rejection_reason}
                  </p>
                </div>
              </div>
            )}

            {/* Details */}
            <section>
              <SectionLabel>Details</SectionLabel>
              <div className="divide-y divide-border/60 rounded-xl border bg-card px-4">
                <Row
                  label="Requested by"
                  value={
                    request.employee ? employeeName(request.employee) : "—"
                  }
                  icon={User}
                />
                <Row
                  label="Category"
                  value={request.expense_category}
                  icon={Tag}
                />
                <Row
                  label="Balance"
                  value={money(request.balance ?? request.requested_amount)}
                  icon={Banknote}
                />
                {purchaseOrder && (
                  <Row
                    label="Purchase order"
                    value={purchaseOrder.po_number}
                    icon={ShoppingCart}
                  />
                )}
                <Row
                  label="Needed by"
                  value={shortDate(request.required_disbursement_date)}
                  icon={CalendarDays}
                />
                <Row
                  label="Payment method"
                  value={paymentMethodLabel(request.payment_method)}
                  icon={CreditCard}
                />
                <Row
                  label="Submitted"
                  value={dateTime(request.created_at)}
                  icon={Hash}
                />
                {request.reviewed_by && (
                  <Row
                    label="Reviewed by"
                    value={employeeName(request.reviewed_by)}
                    icon={User}
                  />
                )}
              </div>
            </section>

            {/* Release details */}
            {request.form_generated_at && (
              <section>
                <SectionLabel>Disbursement</SectionLabel>
                <div className="divide-y divide-border/60 rounded-xl border bg-card px-4">
                  <Row
                    label="Actual amount"
                    value={
                      request.actual_disbursed_amount !== null
                        ? money(request.actual_disbursed_amount)
                        : "—"
                    }
                    icon={Banknote}
                  />
                  <Row
                    label="Disbursed on"
                    value={shortDate(request.disbursed_at)}
                    icon={CalendarDays}
                  />
                  <Row
                    label="Actual method"
                    value={paymentMethodLabel(request.actual_payment_method)}
                    icon={CreditCard}
                  />
                  <Row
                    label="Reference"
                    value={request.reference_number || "—"}
                    icon={Hash}
                  />
                  <Row
                    label="Form generated"
                    value={dateTime(request.form_generated_at)}
                    icon={FileText}
                  />
                </div>
              </section>
            )}

            {request.remarks && (
              <section>
                <SectionLabel>Remarks</SectionLabel>
                <p className="rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground">
                  {request.remarks}
                </p>
              </section>
            )}

            {/* Supporting document — in-app preview, same as the admin workspace */}
            {request.supporting_document_url && (
              <section>
                <SectionLabel>Attachment</SectionLabel>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-xl border bg-card p-3 text-left transition-colors hover:border-primary/30 hover:bg-muted/30"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="h-4 w-4" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">
                      Supporting document
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Tap to preview
                    </span>
                  </span>
                  <Eye className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
              </section>
            )}

            {/* Lifetime trail */}
            <CashRequestHistory
              updates={request.updates}
              currentEmployeeId={currentEmployeeId}
              variant="admin"
            />
          </div>

          {/* ── Footer actions ──────────────────────────────────── */}
          <div className="flex flex-col-reverse gap-2 border-t bg-background/95 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              {hasBalance && (
                <Button
                  variant="outline"
                  className="cursor-pointer border-amber-500/40 text-amber-600 hover:bg-amber-50 hover:text-amber-700 dark:text-amber-400 dark:hover:bg-amber-950/30"
                  disabled={loading}
                  onClick={() => setOpenReturn(true)}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Issue Return
                </Button>
              )}

              {canCancel && (
                <Button
                  variant="outline"
                  className="cursor-pointer border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive"
                  disabled={loading}
                  onClick={() =>
                    run(
                      () => cancelCashDisbursementRequest(request.id),
                      "Request cancelled."
                    )
                  }
                >
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <XCircle className="mr-2 h-4 w-4" />
                  )}
                  Cancel Request
                </Button>
              )}

              {canDownloadForm && (
                <Button
                  variant="outline"
                  className="cursor-pointer"
                  disabled={loading}
                  onClick={() =>
                    run(
                      () =>
                        downloadCashDisbursementForm(
                          request.id,
                          request.request_number
                        ),
                      "Form downloaded."
                    )
                  }
                >
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="mr-2 h-4 w-4" />
                  )}
                  Download Form
                </Button>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                variant="ghost"
                className="cursor-pointer"
                disabled={loading}
                onClick={close}
              >
                Close
              </Button>

              {canEdit && (
                <Button
                  variant="outline"
                  className="cursor-pointer"
                  disabled={loading}
                  onClick={() => onEdit(request)}
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Update Request
                </Button>
              )}

              {isReturned && isOwner && (
                <Button
                  className="cursor-pointer"
                  disabled={loading}
                  onClick={() =>
                    run(
                      () => resubmitCashDisbursementRequest(request.id),
                      "Request resubmitted for review."
                    )
                  }
                >
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <RotateCcw className="mr-2 h-4 w-4" />
                  )}
                  Resubmit Request
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {request.supporting_document_url && (
        <DocumentPreviewDialog
          url={request.supporting_document_url}
          title="Supporting document"
          open={previewOpen}
          onOpenChange={setPreviewOpen}
        />
      )}

      {/* Issue a cash return against the remaining balance. */}
      <CashReturnForm
        open={openReturn}
        setOpen={setOpenReturn}
        disbursement={request}
        onSuccess={() => {
          onChanged?.()
          onOpenChange(false)
        }}
      />
    </>
  )
}

export default PurchaseOrderDisbursementViewDialog
