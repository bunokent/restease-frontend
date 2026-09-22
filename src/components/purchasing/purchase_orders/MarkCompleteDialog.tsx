import { useState, type SetStateAction } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Calendar,
  Building2,
  FileText,
  ReceiptText,
  AlertCircle,
  Loader2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import type { PurchaseOrder } from "@/types/purchasing.type.ts"
import { markAsCompleted } from "@/services/purchasing.service.ts"
import * as React from "react"
import type { AxiosError } from "axios"
import { useRevalidator } from "react-router-dom"

interface MarkCompleteDialogProps {
  open: boolean
  setOpen: (open: boolean) => void
  purchaseOrder: PurchaseOrder
  setPurchaseOrder: React.Dispatch<SetStateAction<PurchaseOrder>>
}

interface ApiErrorResponse {
  message: string
  errors?: Record<string, string[]>
}

export function MarkCompleteDialog({
  open,
  setOpen,
  purchaseOrder,
  setPurchaseOrder,
}: MarkCompleteDialogProps) {
  const [receiptNumber, setReceiptNumber] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const revalidate = useRevalidator()

  const reset = () => {
    setReceiptNumber("")
    setErrors(null)
  }

  const handleClose = (v: boolean) => {
    setOpen(v)
    if (!v) reset()
  }

  async function handleSubmit() {
    const trimmed = receiptNumber.trim()

    try {
      setIsSubmitting(true)
      setErrors(null)

      const response = await markAsCompleted(purchaseOrder.id, {
        receipt_number: trimmed,
      })

      toast.success(response?.message ?? "Purchase order marked as completed.")

      setPurchaseOrder((prev) => ({
        ...prev,
        status: "completed",
        receipt_number: trimmed,
      }))

      handleClose(false)
      revalidate.revalidate()
    } catch (err) {
      const axiosError = err as AxiosError<ApiErrorResponse>

      if (axiosError.response?.status === 422) {
        setErrors(axiosError.response.data.errors ?? null)
        return
      }

      if (axiosError.response?.status && axiosError.response.status >= 400) {
        toast.error(
          axiosError.response.data?.message ?? "Something went wrong."
        )
        return
      }

      toast.error("Something went wrong. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "N/A"
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    } catch {
      return dateString
    }
  }

  const supplierName =
    purchaseOrder.supplier?.name ??
    `Supplier #${purchaseOrder.supplier_id?.slice(0, 8) ?? "N/A"}`

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Mark as Complete</DialogTitle>
          <DialogDescription>
            Enter the receipt number to mark this purchase order as completed.
          </DialogDescription>
        </DialogHeader>

        {/* PO summary strip */}
        <div className="space-y-1.5 rounded-md border bg-muted/30 p-3">
          <div className="flex items-center gap-2 text-sm">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{purchaseOrder.po_number}</span>
            <Badge variant="outline" className="ml-auto text-xs capitalize">
              {purchaseOrder.status}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Building2 className="h-4 w-4" />
            <span>{supplierName}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>Due: {formatDate(purchaseOrder.due_date)}</span>
          </div>
        </div>

        {/* Receipt number input */}
        <div className="space-y-2 py-2">
          <Label htmlFor="receipt_number">
            Receipt Number <span className="text-destructive">*</span>
          </Label>
          <div className="relative">
            <ReceiptText className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="receipt_number"
              autoFocus
              value={receiptNumber}
              onChange={(e) => {
                if (errors?.receipt_number) {
                  setErrors((prev) => {
                    if (!prev) return prev
                    const next = { ...prev }
                    delete next.receipt_number
                    return Object.keys(next).length > 0 ? next : null
                  })
                }
                setReceiptNumber(e.target.value)
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isSubmitting) {
                  e.preventDefault()
                  handleSubmit()
                }
              }}
              placeholder="e.g., OR-2026-00042"
              className={cn(
                "pl-9",
                errors?.receipt_number &&
                  "border-destructive focus-visible:ring-destructive/30"
              )}
              aria-invalid={!!errors?.receipt_number}
              disabled={isSubmitting}
            />
          </div>
          {errors?.receipt_number ? (
            <p className="flex items-center gap-1.5 text-[12px] text-destructive">
              <AlertCircle className="h-3 w-3 shrink-0" />
              {errors.receipt_number[0]}
            </p>
          ) : (
            <p className="text-[12px] text-muted-foreground">
              The official receipt or invoice number tied to this purchase.
            </p>
          )}
        </div>

        <DialogFooter>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => handleClose(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              // disabled={isSubmitting || !receiptNumber.trim()}
              className="cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Mark as Complete"
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
