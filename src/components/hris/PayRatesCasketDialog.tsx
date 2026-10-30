import { useState, type Dispatch, type SetStateAction } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { useRevalidator } from "react-router-dom"
import { format, parseISO } from "date-fns"
import { Boxes, Check, Pencil, Plus, Sun } from "lucide-react"

import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"

import { createPayRate, editPayRate } from "@/services/hris.service.ts"
import type { PayRate, PayRateCasket, PayRateRole } from "@/types/hris.type.ts"
import { cn } from "@/lib/utils"

interface Props {
  open: boolean
  setOpen: Dispatch<SetStateAction<boolean>>
  casket: PayRateCasket | null
  roles: PayRateRole[]
  /** Every rate recorded for this casket (all roles / periods). */
  payRates: PayRate[]
}

type RateStatus = "active" | "scheduled" | "expired"

const STATUS_STYLES: Record<RateStatus, string> = {
  active:
    "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400",
  scheduled:
    "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400",
  expired: "bg-muted text-muted-foreground ring-border",
}

const STATUS_LABELS: Record<RateStatus, string> = {
  active: "Active",
  scheduled: "Scheduled",
  expired: "Expired",
}

const formatPeso = (value: number | string) =>
  `₱${Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const formatDate = (value: string) => format(parseISO(value), "MMM d, yyyy")

function rateStatus(rate: PayRate): RateStatus {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  if (parseISO(rate.effective_from) > today) return "scheduled"
  if (rate.effective_to && parseISO(rate.effective_to) < today) return "expired"

  return "active"
}

/**
 * The feedback line under a field. It always reserves its height, so showing
 * an error never pushes the neighbouring fields around — the form keeps its
 * alignment (mirrors the employee form's `FieldError`).
 */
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
 * Manage the manufacturing pay rates of a single casket — the carpenter,
 * painter and designer each get their own rate (with its own effective
 * window), recorded here just like the role-based pay rates elsewhere.
 */
const PayRatesCasketDialog = ({
  open,
  setOpen,
  casket,
  roles,
  payRates,
}: Props) => {
  const revalidator = useRevalidator()

  const [roleId, setRoleId] = useState<number | null>(null)
  const [dayRate, setDayRate] = useState("")
  const [effectiveFrom, setEffectiveFrom] = useState("")
  const [effectiveTo, setEffectiveTo] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)

  // Reseed the form whenever the dialog opens.
  if (open !== wasOpen) {
    setWasOpen(open)

    if (open) {
      setRoleId(roles[0]?.id ?? null)
      setDayRate("")
      setEffectiveFrom("")
      setEffectiveTo("")
      setEditingId(null)
      setErrors(null)
    }
  }

  if (!casket) {
    return null
  }

  // Captured after the guard so the submit handler keeps the narrowed id.
  const casketId = casket.id

  function resetForm() {
    setRoleId(roles[0]?.id ?? null)
    setDayRate("")
    setEffectiveFrom("")
    setEffectiveTo("")
    setEditingId(null)
    setErrors(null)
  }

  function startEdit(rate: PayRate) {
    setEditingId(rate.id)
    setRoleId(rate.role_id)
    setDayRate(String(Number(rate.day_rate)))
    setEffectiveFrom(rate.effective_from.slice(0, 10))
    setEffectiveTo(rate.effective_to ? rate.effective_to.slice(0, 10) : "")
    setErrors(null)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    // Field-level problems are shown under their own input, not as a toast.
    const clientErrors: Record<string, string[]> = {}

    if (roleId === null) {
      clientErrors.role_id = ["Please choose a role."]
    }

    if (dayRate === "" || Number.isNaN(Number(dayRate))) {
      clientErrors.day_rate = ["The rate is required."]
    } else if (Number(dayRate) < 0) {
      clientErrors.day_rate = ["The rate must be at least 0."]
    }

    if (!effectiveFrom) {
      clientErrors.effective_from = ["The effective from date is required."]
    }

    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors)
      return
    }

    // Guarded by the validation above — narrows the id for the payload.
    if (roleId === null) {
      return
    }

    setLoading(true)

    const payload = {
      role_id: roleId,
      casket_id: casketId,
      day_rate: dayRate,
      night_rate: null,
      effective_from: effectiveFrom,
      effective_to: effectiveTo || null,
    }

    try {
      const response =
        editingId !== null
          ? await editPayRate(editingId, payload)
          : await createPayRate(payload)

      toast.success(response?.message)
      resetForm()
      revalidator.revalidate()
    } catch (error) {
      const axiosError = error as AxiosError
      const body = axiosError.response?.data as
        | { errors?: Record<string, string[]>; message?: string }
        | undefined

      const fieldKeys = [
        "role_id",
        "day_rate",
        "effective_from",
        "effective_to",
      ]

      if (body?.errors) {
        setErrors(body.errors)

        // Anything the form has no slot for is surfaced as a toast instead.
        const unmapped = Object.keys(body.errors).find(
          (key) => !fieldKeys.includes(key)
        )

        if (unmapped) {
          toast.error(body.errors[unmapped][0])
        }
      } else {
        setErrors(null)
        toast.error(body?.message ?? "Something went wrong")
      }
    } finally {
      setLoading(false)
    }
  }

  const rows = [...payRates].sort((a, b) =>
    a.effective_from < b.effective_from ? 1 : -1
  )

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (loading && !next) return
        setOpen(next)
        if (!next) resetForm()
      }}
    >
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="border-b px-6 py-5">
          <div className="flex items-start gap-3 pr-8">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Boxes className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-lg">Casket Pay Rates</DialogTitle>
              <DialogDescription className="mt-0.5 truncate">
                {casket.name} · {casket.color} · {casket.size}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
            {/* Rate form */}
            <div className="space-y-4 rounded-xl border bg-muted/30 p-4">
              <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                {editingId ? "Edit rate" : "Add a rate"}
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select
                    value={roleId ? String(roleId) : ""}
                    onValueChange={(value) => setRoleId(Number(value))}
                    disabled={loading}
                  >
                    <SelectTrigger className="w-full" aria-invalid={!!errors?.role_id}>
                      <SelectValue>
                        {roles.find((role) => role.id === roleId)?.display_name ??
                          "Select a role"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((role) => (
                        <SelectItem key={role.id} value={String(role.id)}>
                          {role.display_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldFeedback error={errors?.role_id?.[0]} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="casket-day-rate">Rate per casket (₱)</Label>
                  <Input
                    id="casket-day-rate"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={dayRate}
                    onChange={(e) => setDayRate(e.target.value)}
                    disabled={loading}
                    aria-invalid={!!errors?.day_rate}
                  />
                  <FieldFeedback error={errors?.day_rate?.[0]} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="casket-from">Effective from</Label>
                  <Input
                    id="casket-from"
                    type="date"
                    value={effectiveFrom}
                    onChange={(e) => setEffectiveFrom(e.target.value)}
                    disabled={loading}
                    aria-invalid={!!errors?.effective_from}
                  />
                  <FieldFeedback error={errors?.effective_from?.[0]} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="casket-to">Effective to</Label>
                  <Input
                    id="casket-to"
                    type="date"
                    value={effectiveTo}
                    onChange={(e) => setEffectiveTo(e.target.value)}
                    disabled={loading}
                    aria-invalid={!!errors?.effective_to}
                  />
                  <FieldFeedback
                    error={errors?.effective_to?.[0]}
                    hint="Leave blank for the current rate."
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                {editingId && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="cursor-pointer"
                    disabled={loading}
                    onClick={resetForm}
                  >
                    Cancel edit
                  </Button>
                )}
                <Button type="submit" className="cursor-pointer" disabled={loading}>
                  {loading ? (
                    <Spinner className="mr-2" />
                  ) : editingId ? (
                    <Check className="mr-2 h-4 w-4" />
                  ) : (
                    <Plus className="mr-2 h-4 w-4" />
                  )}
                  {editingId ? "Save Rate" : "Add Rate"}
                </Button>
              </div>
            </div>

            {/* Recorded rates */}
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Recorded rates
              </p>

              {rows.length === 0 ? (
                <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                  No rates recorded for this casket yet.
                </p>
              ) : (
                <div className="divide-y rounded-xl border bg-card">
                  {rows.map((rate) => {
                    const status = rateStatus(rate)
                    const roleLabel =
                      roles.find((role) => role.id === rate.role_id)
                        ?.display_name ?? "—"

                    return (
                      <div
                        key={rate.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground">
                            {roleLabel}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {formatDate(rate.effective_from)}
                            {rate.effective_to
                              ? ` – ${formatDate(rate.effective_to)}`
                              : " – ongoing"}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums">
                            <Sun className="h-3.5 w-3.5 text-amber-500" />
                            {formatPeso(rate.day_rate)}
                          </span>
                          <span
                            className={cn(
                              "hidden rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 sm:inline",
                              STATUS_STYLES[status]
                            )}
                          >
                            {STATUS_LABELS[status]}
                          </span>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 cursor-pointer rounded-lg text-muted-foreground hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40"
                            title="Edit"
                            disabled={loading}
                            onClick={() => startEdit(rate)}
                          >
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Edit</span>
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end border-t bg-muted/30 px-6 py-4">
            <Button
              type="button"
              variant="outline"
              className="cursor-pointer"
              disabled={loading}
              onClick={() => {
                setOpen(false)
                resetForm()
              }}
            >
              Done
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default PayRatesCasketDialog
