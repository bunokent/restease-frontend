import { useState } from "react"
import type {
  CreatePayRateRequest,
  PayRate,
  PayRateRole,
} from "@/types/hris.type.ts"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Button } from "@/components/ui/button.tsx"
import { cn } from "@/lib/utils.ts"
import * as React from "react"
import type { AxiosError } from "axios"
import { createPayRate, editPayRate } from "@/services/hris.service.ts"
import { Spinner } from "@/components/ui/spinner.tsx"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import { useRevalidator } from "react-router-dom"

interface Props {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  role: PayRateRole | null
  payRate?: PayRate | null
}

const emptyForm = (roleId: number): CreatePayRateRequest => ({
  role_id: roleId,
  day_rate: "",
  night_rate: "",
  effective_from: "",
  effective_to: "",
})

/**
 * The feedback line under a field. It always reserves its height, so revealing
 * an error never pushes the surrounding fields around (mirrors the employee
 * form's `FieldError`).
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

const PayRatesDialog = ({ open, setOpen, role, payRate }: Props) => {
  const isEdit = Boolean(payRate)

  const [data, setData] = useState<CreatePayRateRequest>(() =>
    payRate
      ? {
          role_id: payRate.role_id,
          day_rate: payRate.day_rate,
          night_rate: payRate.night_rate,
          effective_from: payRate.effective_from,
          effective_to: payRate.effective_to,
        }
      : emptyForm(role?.id ?? 0)
  )
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const revalidator = useRevalidator()

  const roleLabel = payRate?.role?.display_name ?? role?.display_name ?? ""

  // Drivers are paid by the hour worked; manufacturing roles are paid per task.
  const hourly =
    (payRate?.role?.name ?? role?.name) === "driver"
  const rateUnit = hourly ? " (per hour)" : ""

  function resetForm() {
    setData(emptyForm(role?.id ?? 0))
    setErrors(null)
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setData((prev) => ({ ...prev, [name]: value }))
  }

  function handleOpenChange(next: boolean) {
    if (loading && !next) return
    setOpen(next)
    if (!next) resetForm()
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)

    const payload: CreatePayRateRequest = {
      role_id: data.role_id,
      day_rate: data.day_rate,
      night_rate:
        data.night_rate === "" || data.night_rate === undefined
          ? null
          : data.night_rate,
      effective_from: data.effective_from,
      effective_to:
        data.effective_to === "" || data.effective_to === undefined
          ? null
          : data.effective_to,
    }

    try {
      const response =
        isEdit && payRate
          ? await editPayRate(payRate.id, payload)
          : await createPayRate(payload)

      setErrors(null)
      toast.success(response?.message)
      resetForm()
      setOpen(false)
      revalidator.revalidate()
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

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle className="text-xl">
            {isEdit ? "Edit Pay Rate" : "New Pay Rate"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Update the pay rate for ${roleLabel}.`
              : `Set a ${hourly ? "per-hour" : "task-based"} pay rate for ${roleLabel || "the selected role"}.`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
            {/* Role (read-only) */}
            <div className="space-y-2">
              <Label>Role</Label>
              <div className="flex h-9 items-center rounded-lg border bg-muted/40 px-3 text-sm font-medium">
                {roleLabel || "—"}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="day_rate">Day Rate{rateUnit}</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  name="day_rate"
                  id="day_rate"
                  placeholder="0.00"
                  value={data.day_rate}
                  onChange={handleChange}
                  aria-invalid={!!errors?.day_rate}
                />
                <FieldFeedback error={errors?.day_rate?.[0]} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="night_rate">Night Rate{rateUnit}</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  name="night_rate"
                  id="night_rate"
                  placeholder="Optional"
                  value={data.night_rate ?? ""}
                  onChange={handleChange}
                  aria-invalid={!!errors?.night_rate}
                />
                <FieldFeedback
                  error={errors?.night_rate?.[0]}
                  hint={
                    hourly
                      ? "Charged per hour worked (retrieved_at → arrived_at). Leave blank for no night differential."
                      : "Leave blank for flat-rate roles with no shift differential."
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Effective From */}
              <div className="space-y-2">
                <Label htmlFor="effective_from">Effective From</Label>
                <Input
                  id="effective_from"
                  name="effective_from"
                  type="date"
                  value={data.effective_from ?? ""}
                  onChange={handleChange}
                  aria-invalid={!!errors?.effective_from}
                  className={cn(errors?.effective_from && "border-red-400")}
                />
                <FieldFeedback error={errors?.effective_from?.[0]} />
              </div>

              {/* Effective To */}
              <div className="space-y-2">
                <Label htmlFor="effective_to">Effective To</Label>
                <Input
                  id="effective_to"
                  name="effective_to"
                  type="date"
                  value={data.effective_to ?? ""}
                  onChange={handleChange}
                  aria-invalid={!!errors?.effective_to}
                  className={cn(errors?.effective_to && "border-red-400")}
                />
                <FieldFeedback
                  error={errors?.effective_to?.[0]}
                  hint="Leave blank for the current/ongoing rate."
                />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2 border-t bg-muted/30 px-6 py-4">
            <Button
              type="button"
              variant="outline"
              className="cursor-pointer"
              onClick={() => handleOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="cursor-pointer"
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  {isEdit ? "Saving" : "Creating"}
                  <Spinner className="spin-in" />
                </div>
              ) : isEdit ? (
                "Save Changes"
              ) : (
                "Create Pay Rate"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default PayRatesDialog
