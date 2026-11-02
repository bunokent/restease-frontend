import { useState } from "react"
import type { Dispatch, SetStateAction } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import {
  Banknote,
  CalendarIcon,
  Info,
  Loader2,
  RotateCcw,
  Wallet,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

import { createCashReturn } from "@/services/requisition.service"
import type { CashDisbursementRequest } from "@/types/requisition.type"
import { employeeName, money } from "../constants"
import { cn } from "@/lib/utils"

interface Props {
  open: boolean
  setOpen: Dispatch<SetStateAction<boolean>>
  /** The disbursement whose unused balance is being returned. */
  disbursement: CashDisbursementRequest
  onSuccess?: () => void
}

const today = () => new Date().toISOString().split("T")[0]

function FieldFeedback({ error, hint }: { error?: string; hint?: string }) {
  return (
    <p
      className={cn(
        "min-h-[1.125rem] text-xs leading-[1.125rem] break-words",
        error ? "text-red-500" : "text-muted-foreground"
      )}
    >
      {error ?? hint ?? ""}
    </p>
  )
}

/**
 * Issue a cash return: the unused cash left on a disbursement, handed back to
 * the administrator. The amount may not exceed the disbursement's balance.
 */
const CashReturnForm = ({ open, setOpen, disbursement, onSuccess }: Props) => {
  const balance = Number(disbursement.balance ?? 0)

  const [amount, setAmount] = useState("")
  const [returnedAt, setReturnedAt] = useState(today())
  const [remarks, setRemarks] = useState("")
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState(false)

  const close = () => {
    if (!loading) setOpen(false)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const value = Number(amount)
    const localErrors: Record<string, string[]> = {}

    if (!value || value <= 0) {
      localErrors.amount = ["Enter an amount greater than zero."]
    } else if (value > balance) {
      localErrors.amount = [
        `Cannot exceed the remaining balance of ${money(balance)}.`,
      ]
    }

    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors)
      return
    }

    setLoading(true)
    setErrors(null)

    try {
      await createCashReturn(disbursement.id, {
        amount: value,
        returned_at: returnedAt,
        remarks: remarks.trim() || null,
      })

      toast.success("Cash return issued successfully.")
      setOpen(false)
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>
      if (axiosError.response?.status === 422 && axiosError.response.data?.errors) {
        setErrors(axiosError.response.data.errors)
      } else {
        toast.error(
          axiosError.response?.data?.message ??
            "Failed to issue the cash return."
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!loading) setOpen(next)
      }}
    >
      <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        {/* ── Hero header ─────────────────────────────────────── */}
        <div className="relative shrink-0 overflow-hidden border-b bg-gradient-to-br from-muted/60 via-background to-background px-6 pt-6 pb-5">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 -right-16 h-44 w-44 rounded-full bg-amber-500 opacity-20 blur-3xl"
          />
          <DialogHeader className="relative">
            <div className="flex items-start gap-3 pr-8">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <RotateCcw className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-base leading-tight font-semibold">
                  Issue Cash Return
                </DialogTitle>
                <DialogDescription className="mt-0.5 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                  {disbursement.request_number}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Available balance */}
          <div className="relative mt-4 rounded-xl border bg-background/70 p-4">
            <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              Returnable balance
            </p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums">
              {money(balance)}
            </p>
            <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-muted-foreground">
              {disbursement.purpose}
            </p>
          </div>
        </div>

        {/* ── Form ────────────────────────────────────────────── */}
        <form
          id="cash-return-form"
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 py-5"
        >
          <div className="flex items-start gap-2.5 rounded-xl border border-primary/15 bg-primary/5 p-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Return the unused cash left on this disbursement.{" "}
              {disbursement.employee
                ? `${employeeName(disbursement.employee)} is recorded as the returner.`
                : "You are recorded as the returner."}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="return-amount">
              Amount to return (₱){" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="return-amount"
              type="number"
              min="0.01"
              step="0.01"
              max={balance}
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={loading}
              aria-invalid={!!errors?.amount}
              className={cn(
                "h-11 rounded-xl tabular-nums",
                errors?.amount &&
                  "border-destructive focus-visible:ring-destructive/30"
              )}
            />
            <FieldFeedback
              error={errors?.amount?.[0]}
              hint={`Up to ${money(balance)}.`}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="return-date">
              Return date <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <CalendarIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="return-date"
                type="date"
                value={returnedAt}
                onChange={(e) => setReturnedAt(e.target.value)}
                disabled={loading}
                className="h-11 rounded-xl pl-10"
              />
            </div>
            <FieldFeedback error={errors?.returned_at?.[0]} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="return-remarks">Remarks</Label>
            <Textarea
              id="return-remarks"
              rows={3}
              className="min-h-20 rounded-xl"
              placeholder="Optional notes about this return..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              disabled={loading}
              aria-invalid={!!errors?.remarks}
            />
            <FieldFeedback error={errors?.remarks?.[0]} />
          </div>
        </form>

        {/* ── Footer ──────────────────────────────────────────── */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t bg-muted/30 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Banknote className="h-4 w-4" />
            Balance {money(balance)}
          </span>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="ghost"
              className="cursor-pointer"
              disabled={loading}
              onClick={close}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="cash-return-form"
              disabled={loading}
              className="cursor-pointer bg-amber-600 text-white hover:bg-amber-700"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Issuing…
                </>
              ) : (
                <>
                  <Wallet className="mr-2 h-4 w-4" />
                  Issue Cash Return
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default CashReturnForm
