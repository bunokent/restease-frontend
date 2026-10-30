import { useState } from "react"
import type { Dispatch, SetStateAction } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { Loader2, Pencil, RotateCcw } from "lucide-react"

import { Button } from "@/components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"

import CashDisbursementForm from "../CashDisbursementForm.tsx"
import { resubmitCashDisbursementRequest } from "@/services/requisition.service.ts"
import type { CashDisbursementRequest } from "@/types/requisition.type.ts"

interface Props {
  open: boolean
  setOpen: Dispatch<SetStateAction<boolean>>
  request: CashDisbursementRequest | null
  onSuccess?: () => void
}

const FORM_ID = "hr-cash-disbursement-form"

/**
 * HR's update / resubmit dialog for a payroll-period disbursement request.
 *
 * The purpose and expense category are fixed by the payroll period and shown
 * read-only, there is no supporting document to attach, and the submit button
 * lives in a fixed footer at the very bottom of the dialog. A request that was
 * returned for correction is resubmitted in the same flow, exactly like the
 * carpenter's request lifecycle.
 */
const HrCashDisbursementResubmitDialog = ({
  open,
  setOpen,
  request,
  onSuccess,
}: Props) => {
  const [resubmitting, setResubmitting] = useState(false)
  const [formLoading, setFormLoading] = useState(false)

  if (!request) {
    return null
  }

  const isReturned = request.status === "returned"
  const busy = formLoading || resubmitting

  async function handleSuccess() {
    // A returned request must be resubmitted once the corrections are saved.
    if (isReturned) {
      setResubmitting(true)
      try {
        await resubmitCashDisbursementRequest(request!.id)
        toast.success("Request resubmitted for review.")
        setOpen(false)
        onSuccess?.()
      } catch (error) {
        const message = (error as AxiosError<{ message?: string }>).response
          ?.data?.message
        toast.error(message ?? "Failed to resubmit the request.")
      } finally {
        setResubmitting(false)
      }

      return
    }

    setOpen(false)
    onSuccess?.()
  }

  const Icon = isReturned ? RotateCcw : Pencil

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) setOpen(next)
      }}
    >
      <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        {/* ── Header ──────────────────────────────────────────── */}
        <div className="relative shrink-0 overflow-hidden border-b bg-gradient-to-br from-muted/60 via-background to-background px-6 py-5">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 -right-16 h-40 w-40 rounded-full bg-primary opacity-20 blur-3xl"
          />

          <DialogHeader className="relative">
            <div className="flex items-start gap-3 pr-8">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-base leading-tight font-semibold">
                  {isReturned
                    ? "Update & Resubmit Request"
                    : "Update Cash Disbursement Request"}
                </DialogTitle>
                <DialogDescription className="mt-0.5 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                  {request.request_number}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {isReturned && request.return_reason && (
            <div className="relative mt-4 flex items-start gap-2.5 rounded-xl border border-orange-500/30 bg-orange-500/10 p-3">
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
        </div>

        {/* ── Scrollable fields ───────────────────────────────── */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          <CashDisbursementForm
            key={request.id}
            formId={FORM_ID}
            hideFooter
            lockPurpose
            lockExpenseCategory
            hideSupportingDocument
            request={request}
            onLoadingChange={setFormLoading}
            onSuccess={handleSuccess}
          />
        </div>

        {/* ── Fixed footer ────────────────────────────────────── */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t bg-background/95 px-5 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            className="cursor-pointer"
            disabled={busy}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            className="cursor-pointer"
            disabled={busy}
          >
            {busy ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {resubmitting ? "Resubmitting…" : "Saving…"}
              </>
            ) : isReturned ? (
              "Save & Resubmit"
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default HrCashDisbursementResubmitDialog
