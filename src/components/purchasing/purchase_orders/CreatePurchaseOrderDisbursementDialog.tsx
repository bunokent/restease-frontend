import { useState } from "react"
import type { Dispatch, SetStateAction } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { FileText, Info, Loader2, Upload, Wallet, X } from "lucide-react"

import { Button } from "@/components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Textarea } from "@/components/ui/textarea.tsx"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"

import { createPurchaseOrderDisbursement } from "@/services/purchasing.service.ts"
import type { PurchaseOrder } from "@/types/purchasing.type.ts"
import type { PaymentMethod } from "@/types/requisition.type.ts"
import { PAYMENT_METHODS } from "@/components/requisition/cash/constants"
import { cn } from "@/lib/utils"

interface Props {
  open: boolean
  setOpen: Dispatch<SetStateAction<boolean>>
  purchaseOrder: PurchaseOrder
  onSuccess?: () => void
}

const defaultDate = () => {
  const date = new Date()
  date.setDate(date.getDate() + 3)
  return date.toISOString().split("T")[0]
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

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
 * The fallback cash disbursement a property custodian raises by hand on an
 * approved pay-on-purchase order — used when the released amount no longer
 * covers the actual cost. The amount defaults to the order total.
 */
const CreatePurchaseOrderDisbursementDialog = ({
  open,
  setOpen,
  purchaseOrder,
  onSuccess,
}: Props) => {
  const poTotal = Number(purchaseOrder.total) || 0

  const [data, setData] = useState({
    purpose: `Additional payment for purchase order ${purchaseOrder.po_number}`,
    requested_amount: poTotal ? String(poTotal) : "",
    required_disbursement_date: defaultDate(),
    payment_method: ((purchaseOrder.payment_method as PaymentMethod) ??
      "cash") as PaymentMethod,
    remarks: "",
  })
  const [supportingDocument, setSupportingDocument] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState(false)

  function handleInput(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target
    setData((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => {
      if (!prev?.[name]) return prev
      const next = { ...prev }
      delete next[name]
      return Object.keys(next).length ? next : null
    })
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const localErrors: Record<string, string[]> = {}
    if (!data.purpose.trim()) {
      localErrors.purpose = ["The purpose is required."]
    }
    const amount = Number(data.requested_amount)
    if (!amount || amount <= 0) {
      localErrors.requested_amount = [
        "The requested amount must be greater than zero.",
      ]
    }
    if (Object.keys(localErrors).length) {
      setErrors(localErrors)
      return
    }

    setLoading(true)
    setErrors(null)

    try {
      const response = await createPurchaseOrderDisbursement(
        purchaseOrder.id,
        {
          purpose: data.purpose.trim(),
          requested_amount: amount,
          required_disbursement_date: data.required_disbursement_date,
          payment_method: data.payment_method,
          remarks: data.remarks.trim() || null,
        },
        supportingDocument
      )

      toast.success(
        response?.message ?? "Cash disbursement request submitted successfully."
      )
      setOpen(false)
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response?.status === 422) {
        // @ts-expect-error - error bodies are untyped repo-wide
        setErrors(axiosError.response?.data.errors ?? null)
      } else {
        setErrors(null)
        toast.error(
          (axiosError.response?.data as { message?: string })?.message ??
            "Something went wrong while creating the cash disbursement."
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
        {/* ── Header ──────────────────────────────────────────── */}
        <div className="relative shrink-0 overflow-hidden border-b bg-gradient-to-br from-muted/60 via-background to-background px-6 py-5">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 -right-16 h-40 w-40 rounded-full bg-primary opacity-20 blur-3xl"
          />

          <DialogHeader className="relative">
            <div className="flex items-start gap-3 pr-8">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Wallet className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-base leading-tight font-semibold">
                  Request Cash Disbursement
                </DialogTitle>
                <DialogDescription className="mt-0.5 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                  {purchaseOrder.po_number}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* ── Form ────────────────────────────────────────────── */}
        <form
          id="create-po-disbursement-form"
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 py-5"
        >
          <div className="flex items-start gap-2.5 rounded-xl border border-primary/15 bg-primary/5 p-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Request a cash disbursement for this order — the fallback when the
              approved amount no longer covers the actual cost. It goes to an
              administrator for review.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="po-disbursement-purpose">
              Purpose <span className="text-destructive">*</span>
            </Label>
            <Input
              id="po-disbursement-purpose"
              name="purpose"
              className="h-11 rounded-xl"
              value={data.purpose}
              onChange={handleInput}
              disabled={loading}
              aria-invalid={!!errors?.["purpose"]}
            />
            <FieldFeedback error={errors?.["purpose"]?.[0]} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="po-disbursement-amount">
                Amount (₱) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="po-disbursement-amount"
                name="requested_amount"
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                className="h-11 rounded-xl tabular-nums"
                value={data.requested_amount}
                onChange={handleInput}
                disabled={loading}
                aria-invalid={!!errors?.["requested_amount"]}
              />
              <FieldFeedback
                error={errors?.["requested_amount"]?.[0]}
                hint={`Order total: ${new Intl.NumberFormat("en-PH", {
                  style: "currency",
                  currency: "PHP",
                }).format(poTotal)}`}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="po-disbursement-date">
                Required date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="po-disbursement-date"
                name="required_disbursement_date"
                type="date"
                min={new Date().toISOString().split("T")[0]}
                className="h-11 rounded-xl"
                value={data.required_disbursement_date}
                onChange={handleInput}
                disabled={loading}
                aria-invalid={!!errors?.["required_disbursement_date"]}
              />
              <FieldFeedback
                error={errors?.["required_disbursement_date"]?.[0]}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>
              Payment method <span className="text-destructive">*</span>
            </Label>
            <Select
              value={data.payment_method}
              onValueChange={(value) =>
                setData((prev) => ({
                  ...prev,
                  payment_method: (value as PaymentMethod) || "cash",
                }))
              }
              disabled={loading}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue>
                  {PAYMENT_METHODS.find(
                    (method) => method.value === data.payment_method
                  )?.label || "Select payment method"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map((method) => (
                  <SelectItem key={method.value} value={method.value}>
                    {method.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldFeedback error={errors?.["payment_method"]?.[0]} />
          </div>

          <div className="space-y-2">
            <Label>Supporting document</Label>
            {supportingDocument ? (
              <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-card p-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FileText className="h-4 w-4" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">
                    {supportingDocument.name}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {formatFileSize(supportingDocument.size)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSupportingDocument(null)}
                  disabled={loading}
                  aria-label="Remove file"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border/80 bg-muted/30 p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/50">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground">
                  <Upload className="h-4 w-4" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-medium">Upload a file</span>
                  <span className="text-[11px] text-muted-foreground">
                    PDF, JPG, JPEG, PNG · up to 5MB
                  </span>
                </div>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="sr-only"
                  onChange={(e) =>
                    setSupportingDocument(e.target.files?.[0] ?? null)
                  }
                  disabled={loading}
                />
              </label>
            )}
            <FieldFeedback
              error={errors?.["supporting_document"]?.[0]}
              hint="Optional. PDF, JPG, JPEG, or PNG up to 5MB."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="po-disbursement-remarks">Remarks</Label>
            <Textarea
              id="po-disbursement-remarks"
              name="remarks"
              className="min-h-20 rounded-xl"
              rows={3}
              placeholder="Optional additional notes..."
              value={data.remarks}
              onChange={handleInput}
              disabled={loading}
              aria-invalid={!!errors?.["remarks"]}
            />
            <FieldFeedback error={errors?.["remarks"]?.[0]} />
          </div>
        </form>

        {/* ── Footer ──────────────────────────────────────────── */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t bg-background/95 px-6 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            className="cursor-pointer"
            disabled={loading}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-po-disbursement-form"
            className="cursor-pointer"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Requesting…
              </>
            ) : (
              "Request Cash Disbursement"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default CreatePurchaseOrderDisbursementDialog
