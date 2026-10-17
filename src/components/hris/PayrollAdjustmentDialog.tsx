import { useRef, useState } from "react"
import * as React from "react"
import { Plus, Trash2 } from "lucide-react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import type { Payroll, PayrollAdjustmentInput } from "@/types/hris.type.ts"
import {
  updatePayrollBonuses,
  updatePayrollDeductions,
} from "@/services/hris.service.ts"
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

type AdjustmentKind = "deduction" | "bonus"

interface Props {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  payroll: Payroll | null
  kind: AdjustmentKind
  onSuccess?: () => void
}

const formatPeso = (value: number) =>
  `₱${value.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

/**
 * Add or remove the deduction and bonus line items of a draft payroll.
 *
 * The same dialog drives both lists: build up several rows in one sitting (note
 * + amount, then "Add") and the whole list is sent to the server in one save,
 * which updates what exists, creates what is new and drops what was removed.
 */
const PayrollAdjustmentDialog = ({
  open,
  setOpen,
  payroll,
  kind,
  onSuccess,
}: Props) => {
  const isBonus = kind === "bonus"
  const singular = isBonus ? "Bonus" : "Deduction"
  const title = isBonus ? "Bonuses" : "Deductions"

  // Seed the builder from whichever list this dialog is editing.
  const seedRows = (): PayrollAdjustmentInput[] =>
    (isBonus ? (payroll?.bonuses ?? []) : (payroll?.deductions ?? [])).map(
      (row) => ({
        id: row.id,
        note: row.note,
        amount: Number(row.amount),
      })
    )

  const [rows, setRows] = useState<PayrollAdjustmentInput[]>(seedRows)
  const [note, setNote] = useState("")
  const [amount, setAmount] = useState("")
  const [rowError, setRowError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [wasOpen, setWasOpen] = useState<boolean>(open)

  const noteRef = useRef<HTMLInputElement>(null)

  // Reseed the list every time the dialog opens. Adjusting state during render
  // keeps the reset in the same pass as the open instead of cascading renders
  // from an effect.
  if (open !== wasOpen) {
    setWasOpen(open)

    if (open) {
      setRows(seedRows())
      setNote("")
      setAmount("")
      setRowError(null)
      setErrors(null)
    }
  }

  const gross = Number(payroll?.gross_amount ?? 0)
  const listTotal = rows.reduce((sum, row) => sum + Number(row.amount), 0)
  // The list being edited contributes its own total; the opposite list still
  // holds whatever is already saved on the payroll.
  const otherTotal = Number(
    isBonus ? (payroll?.total_deductions ?? 0) : (payroll?.total_bonuses ?? 0)
  )
  const net = isBonus
    ? gross - otherTotal + listTotal
    : gross - listTotal + otherTotal

  function handleOpenChange(next: boolean) {
    if (loading && !next) return
    setOpen(next)
  }

  function addRow() {
    const trimmed = note.trim()
    const parsed = Number(amount)

    if (trimmed === "") {
      setRowError(`Enter a note describing the ${singular.toLowerCase()}.`)
      noteRef.current?.focus()
      return
    }

    if (amount === "" || Number.isNaN(parsed) || parsed <= 0) {
      setRowError("Enter an amount greater than zero.")
      return
    }

    setRows((current) => [
      ...current,
      { note: trimmed, amount: Math.round(parsed * 100) / 100 },
    ])
    setNote("")
    setAmount("")
    setRowError(null)
    noteRef.current?.focus()
  }

  function removeRow(index: number) {
    setRows((current) => current.filter((_, i) => i !== index))
  }

  async function handleSubmit() {
    if (!payroll) return

    setLoading(true)

    try {
      const response = isBonus
        ? await updatePayrollBonuses(payroll.id, { bonuses: rows })
        : await updatePayrollDeductions(payroll.id, { deductions: rows })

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
          <DialogTitle className="text-xl">
            {isBonus ? "Add Bonuses" : "Add Deductions"}
          </DialogTitle>
          <DialogDescription>
            Add any number of {title.toLowerCase()} for{" "}
            {payroll?.employee?.f_name}{" "}
            {payroll?.employee?.l_name ?? "this employee"}. Net pay recalculates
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

          {/* Row builder: note + amount, then Add */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              addRow()
            }}
            className="space-y-2"
          >
            <div className="grid gap-4 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
              <div className="space-y-2">
                <Label htmlFor="adjustment_note">Note</Label>
                <Input
                  ref={noteRef}
                  id="adjustment_note"
                  name="note"
                  autoFocus
                  placeholder={
                    isBonus
                      ? "e.g. Overtime, attendance bonus"
                      : "e.g. Cash advance, uniform"
                  }
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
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
                  <TableHead>Note</TableHead>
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
                      <TableCell className="font-medium">{row.note}</TableCell>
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
                          aria-label={`Remove ${row.note}`}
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
            <Button type="button" onClick={handleSubmit} disabled={loading}>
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
