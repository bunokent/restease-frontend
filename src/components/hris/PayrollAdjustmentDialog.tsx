import { useRef, useState } from "react"
import * as React from "react"
import { Plus, Trash2 } from "lucide-react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import type { Payslip, PayrollAdjustmentInput } from "@/types/hris.type.ts"
import { updatePayslipDeductions } from "@/services/hris.service.ts"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Spinner } from "@/components/ui/spinner.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"

interface Props {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  payslip: Payslip | null
  onSuccess?: () => void
}

const formatPeso = (value: number) =>
  `₱${value.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

/**
 * Add or remove the deduction line items of a draft payslip.
 *
 * Build up several rows in one sitting (note + amount, then "Add") and the
 * whole list is sent to the server in one save, which updates what exists,
 * creates what is new and drops what was removed.
 */
const PayrollAdjustmentDialog = ({
  open,
  setOpen,
  payslip,
  onSuccess,
}: Props) => {
  const title = "Deductions"

  // Seed the builder from the deduction list this dialog is editing.
  const seedRows = (): PayrollAdjustmentInput[] =>
    (payslip?.deductions ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      amount: Number(row.amount),
    }))

  const [rows, setRows] = useState<PayrollAdjustmentInput[]>(seedRows)
  const [name, setName] = useState("")
  const [amount, setAmount] = useState("")
  const [rowError, setRowError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [wasOpen, setWasOpen] = useState<boolean>(open)

  const nameRef = useRef<HTMLInputElement>(null)

  // Reseed the list every time the dialog opens. Adjusting state during render
  // keeps the reset in the same pass as the open instead of cascading renders
  // from an effect.
  if (open !== wasOpen) {
    setWasOpen(open)

    if (open) {
      setRows(seedRows())
      setName("")
      setAmount("")
      setRowError(null)
      setErrors(null)
    }
  }

  const gross = Number(payslip?.gross_amount ?? 0)
  const listTotal = rows.reduce((sum, row) => sum + Number(row.amount), 0)
  const net = gross - listTotal

  // Nothing to save while the list still matches what the payslip came with —
  // keeps a no-op "Save Changes" from re-sending the same deductions.
  const serializeRows = (list: PayrollAdjustmentInput[]) =>
    JSON.stringify(
      list.map((row) => ({
        id: row.id ?? null,
        name: row.name,
        amount: Number(row.amount),
      }))
    )

  const hasChanges = serializeRows(rows) !== serializeRows(seedRows())

  function handleOpenChange(next: boolean) {
    if (loading && !next) return
    setOpen(next)
  }

  function addRow() {
    const trimmed = name.trim()
    const parsed = Number(amount)

    if (trimmed === "") {
      setRowError(`Enter a name describing the deduction.`)
      nameRef.current?.focus()
      return
    }

    if (amount === "" || Number.isNaN(parsed) || parsed <= 0) {
      setRowError("Enter an amount greater than zero.")
      return
    }

    // Deductions may never push the net pay below zero.
    if (listTotal + parsed > gross) {
      setRowError(
        `This deduction would make the net pay negative. You can add up to ${formatPeso(
          Math.max(0, gross - listTotal)
        )} more.`
      )
      return
    }

    setRows((current) => [
      ...current,
      { name: trimmed, amount: Math.round(parsed * 100) / 100 },
    ])
    setName("")
    setAmount("")
    setRowError(null)
    nameRef.current?.focus()
  }

  function removeRow(index: number) {
    setRows((current) => current.filter((_, i) => i !== index))
  }

  async function handleSubmit() {
    if (!payslip || !hasChanges) return

    // Final guard: the saved list must never exceed the gross amount.
    if (listTotal > gross) {
      setErrors({
        deductions: [
          `The total deductions (${formatPeso(
            listTotal
          )}) cannot exceed the gross amount (${formatPeso(
            gross
          )}). Net pay cannot be negative.`,
        ],
      })
      return
    }

    setLoading(true)

    try {
      const response = await updatePayslipDeductions(payslip.id, {
        deductions: rows,
      })

      setErrors(null)
      toast.success(response?.message)
      setOpen(false)
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.response?.status === 422) {
        const body = axiosError.response?.data as
          | { errors?: Record<string, string[]>; message?: string }
          | undefined

        setErrors(body?.errors ?? null)

        if (body?.message) toast.error(body.message)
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

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Add Deductions</DialogTitle>
          <DialogDescription>
            Add any number of deductions for {payslip?.employee?.f_name}{" "}
            {payslip?.employee?.l_name ?? "this employee"}. Net pay recalculates
            automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Gross (read-only) */}
          <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-2.5">
            <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Gross Amount
            </span>
            <span className="text-sm font-semibold text-foreground tabular-nums">
              {formatPeso(gross)}
            </span>
          </div>

          {/* Row builder: name + amount, then Add */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              addRow()
            }}
            className="space-y-2"
          >
            <div className="grid gap-4 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
              <div className="space-y-2">
                <Label htmlFor="adjustment_name">Name</Label>
                <Input
                  ref={nameRef}
                  id="adjustment_name"
                  name="name"
                  autoFocus
                  placeholder="e.g. Cash advance, uniform"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="adjustment_amount">Amount</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  id="adjustment_amount"
                  name="amount"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      addRow()
                    }
                  }}
                  disabled={loading}
                />
              </div>

              <Button
                type="submit"
                variant="outline"
                disabled={loading}
                className="sm:mb-0.5"
              >
                <Plus className="size-4" />
                Add
              </Button>
            </div>

            {rowError && <p className="text-sm text-red-400">{rowError}</p>}
          </form>

          {/* Server-side validation errors (e.g. stale rows, locked payroll) */}
          {errors && Object.keys(errors).length > 0 && (
            <div className="space-y-1 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2">
              {Object.entries(errors).flatMap(([field, messages]) =>
                messages.map((message) => (
                  <p
                    key={`${field}-${message}`}
                    className="text-sm text-red-600 dark:text-red-400"
                  >
                    {message}
                  </p>
                ))
              )}
            </div>
          )}

          {/* The list of rows so far */}
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead className="w-32 text-right">Amount</TableHead>
                  <TableHead className="w-16 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-8 text-center text-sm text-muted-foreground"
                    >
                      No {title.toLowerCase()} added yet. Use the fields above
                      to add one.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row, index) => (
                    <TableRow key={`${row.id ?? "new"}-${index}`}>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {index + 1}
                      </TableCell>
                      <TableCell className="font-medium">{row.name}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatPeso(Number(row.amount))}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => removeRow(index)}
                          disabled={loading}
                          aria-label={`Remove ${row.name}`}
                        >
                          <Trash2 className="size-4 text-red-500" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Totals */}
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-2.5">
              <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                Total {title}
              </span>
              <span className="text-sm font-semibold text-foreground tabular-nums">
                {formatPeso(listTotal)}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-2.5">
              <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                Net Amount
              </span>
              <span
                className={`text-sm font-semibold tabular-nums ${
                  net < 0
                    ? "text-red-600 dark:text-red-400"
                    : "text-green-600 dark:text-green-500"
                }`}
              >
                {formatPeso(net)}
              </span>
            </div>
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
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={loading || !hasChanges}
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  Saving
                  <Spinner className="spin-in" />
                </div>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default PayrollAdjustmentDialog
