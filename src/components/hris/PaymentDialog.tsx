import { useState } from "react"
import * as React from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import type { Payroll } from "@/types/hris.type.ts"
import { recordPayrollPayment } from "@/services/hris.service.ts"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Textarea } from "@/components/ui/textarea.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Spinner } from "@/components/ui/spinner.tsx"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"

interface Props {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  payroll: Payroll | null
  onSuccess?: () => void
}

type PaymentType = "cash" | "cheque"

const formatPeso = (value: string | number) =>
  `₱${Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const today = () => new Date().toISOString().slice(0, 10)

const PaymentDialog = ({ open, setOpen, payroll, onSuccess }: Props) => {
  const [type, setType] = useState<PaymentType>("cash")
  const [amount, setAmount] = useState<string>(() =>
    payroll ? String(Number(payroll.net_amount)) : ""
  )
  const [paidAt, setPaidAt] = useState<string>(today)
  const [invoiceNumber, setInvoiceNumber] = useState<string>("")
  const [chequeNumber, setChequeNumber] = useState<string>("")
  const [bankName, setBankName] = useState<string>("")
  const [accountNumber, setAccountNumber] = useState<string>("")
  const [chequeDate, setChequeDate] = useState<string>(today)
  const [remarks, setRemarks] = useState<string>("")
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState<boolean>(false)

  const net = Number(payroll?.net_amount ?? 0)
  const alreadyPaid = (payroll?.payments ?? []).reduce(
    (total, payment) => total + Number(payment.amount),
    0
  )
  const balance = Math.max(net - alreadyPaid, 0)
  const isPartial = alreadyPaid > 0

  function resetForm() {
    setType("cash")
    setAmount(payroll ? String(Number(payroll.net_amount) - alreadyPaid) : "")
    setPaidAt(today())
    setInvoiceNumber("")
    setChequeNumber("")
    setBankName("")
    setAccountNumber("")
    setChequeDate(today())
    setRemarks("")
    setErrors(null)
  }

  function handleOpenChange(next: boolean) {
    if (loading && !next) return
    setOpen(next)
    if (!next) resetForm()
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!payroll) return

    setLoading(true)

    try {
      const response = await recordPayrollPayment(payroll.id, {
        type,
        amount: Number(amount || 0),
        paid_at: paidAt || null,
        invoice_number: type === "cash" ? invoiceNumber.trim() || null : null,
        cheque_number: type === "cheque" ? chequeNumber.trim() || null : null,
        bank_name: type === "cheque" ? bankName.trim() || null : null,
        account_number: type === "cheque" ? accountNumber.trim() || null : null,
        cheque_date: type === "cheque" ? chequeDate || null : null,
        remarks: remarks.trim() === "" ? null : remarks.trim(),
      })

      setErrors(null)
      toast.success(response?.message)
      resetForm()
      setOpen(false)
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.response?.status === 422) {
        const body = axiosError.response?.data as
          | { errors?: Record<string, string[]> }
          | undefined
        setErrors(body?.errors ?? null)
      } else {
        setErrors(null)
        const body = axiosError.response?.data as
          | { message?: string }
          | undefined
        toast.error(body?.message ?? "Something went wrong")
      }
    } finally {
      setLoading(false)
    }
  }

  const errorFor = (field: string) => errors?.[field]?.[0]

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">Record Payment</DialogTitle>
          <DialogDescription>
            Pay {payroll?.employee?.f_name} {payroll?.employee?.l_name ?? ""}{" "}
            for this week's payroll. The payroll is marked paid once the full
            amount is settled.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-2.5">
            <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              {isPartial ? "Balance" : "Net Amount"}
            </span>
            <span className="text-sm font-semibold text-foreground tabular-nums">
              {formatPeso(balance)}
              {isPartial && (
                <span className="ml-2 text-xs font-normal text-muted-foreground">
                  of {formatPeso(net)}
                </span>
              )}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="payment_type">Payment Type</Label>
              <Select
                value={type}
                onValueChange={(value) => setType(value as PaymentType)}
              >
                <SelectTrigger id="payment_type" className="w-full">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                </SelectContent>
              </Select>
              {errorFor("type") && (
                <p className="text-sm text-red-400">{errorFor("type")}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                id="amount"
                name="amount"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-invalid={!!errorFor("amount")}
              />
              {errorFor("amount") && (
                <p className="text-sm text-red-400">{errorFor("amount")}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="paid_at">Payment Date</Label>
            <Input
              type="date"
              id="paid_at"
              name="paid_at"
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
              aria-invalid={!!errorFor("paid_at")}
            />
            {errorFor("paid_at") && (
              <p className="text-sm text-red-400">{errorFor("paid_at")}</p>
            )}
          </div>

          {type === "cash" ? (
            <div className="space-y-2">
              <Label htmlFor="invoice_number">Invoice Number</Label>
              <Input
                id="invoice_number"
                name="invoice_number"
                placeholder="e.g. OR-1001"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                aria-invalid={!!errorFor("invoice_number")}
              />
              {errorFor("invoice_number") && (
                <p className="text-sm text-red-400">
                  {errorFor("invoice_number")}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="cheque_number">Cheque Number</Label>
                  <Input
                    id="cheque_number"
                    name="cheque_number"
                    placeholder="e.g. 000123"
                    value={chequeNumber}
                    onChange={(e) => setChequeNumber(e.target.value)}
                    aria-invalid={!!errorFor("cheque_number")}
                  />
                  {errorFor("cheque_number") && (
                    <p className="text-sm text-red-400">
                      {errorFor("cheque_number")}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cheque_date">Cheque Date</Label>
                  <Input
                    type="date"
                    id="cheque_date"
                    name="cheque_date"
                    value={chequeDate}
                    onChange={(e) => setChequeDate(e.target.value)}
                    aria-invalid={!!errorFor("cheque_date")}
                  />
                  {errorFor("cheque_date") && (
                    <p className="text-sm text-red-400">
                      {errorFor("cheque_date")}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="bank_name">Bank Name</Label>
                <Input
                  id="bank_name"
                  name="bank_name"
                  placeholder="e.g. BDO, BPI, Landbank"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  aria-invalid={!!errorFor("bank_name")}
                />
                {errorFor("bank_name") && (
                  <p className="text-sm text-red-400">
                    {errorFor("bank_name")}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="account_number">Account Number</Label>
                <Input
                  id="account_number"
                  name="account_number"
                  placeholder="Account the cheque is drawn from"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  aria-invalid={!!errorFor("account_number")}
                />
                {errorFor("account_number") && (
                  <p className="text-sm text-red-400">
                    {errorFor("account_number")}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="remarks">Remarks</Label>
            <Textarea
              id="remarks"
              name="remarks"
              placeholder="Optional notes about this payment."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              aria-invalid={!!errorFor("remarks")}
            />
            {errorFor("remarks") && (
              <p className="text-sm text-red-400">{errorFor("remarks")}</p>
            )}
          </div>

          <DialogFooter className="sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <div className="flex items-center gap-2">
                  Saving
                  <Spinner className="spin-in" />
                </div>
              ) : (
                "Record Payment"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default PaymentDialog
