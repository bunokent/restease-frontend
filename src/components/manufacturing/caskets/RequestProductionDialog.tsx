import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { addDays, format } from "date-fns"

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
import { Checkbox } from "@/components/ui/checkbox"
import WorkerCombobox from "../workers/WorkerCombobox"
import type { WorkerOption } from "@/services/manufacturing.service"
import {
  fetchCasketActiveRates,
  requestProduction,
} from "@/services/manufacturing.service"

interface RequestProductionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  casketId: number
  casketLabel: string
  carpenters: WorkerOption[]
  painters: WorkerOption[]
  designers: WorkerOption[]
  onSuccess?: () => void
}

// ✅ Helper function to get exactly 1 week from today
const getDefaultDeadline = () => {
  return format(addDays(new Date(), 7), "yyyy-MM-dd")
}

const emptyForm = () => ({
  quantity: 1,
  deadline: getDefaultDeadline(),
  carpenter_id: undefined as string | undefined,
  painter_id: undefined as string | undefined,
  designer_id: undefined as string | undefined,
  carpenter_rate: undefined as number | undefined,
  painter_rate: undefined as number | undefined,
  designer_rate: undefined as number | undefined,
  is_urgent: false,
  custom_size: "",
  custom_color: "",
  custom_price: undefined as number | undefined,
})

function RateField({
  label,
  value,
  loading,
  onChange,
}: {
  label: string
  value: number | undefined
  loading: boolean
  onChange: (value: number | undefined) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">
        {label}
      </Label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-muted-foreground">
          ₱
        </span>
        <Input
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          placeholder={loading ? "Loading…" : "0.00"}
          className="pl-7 font-mono tabular-nums"
          value={value ?? ""}
          onChange={(e) =>
            onChange(
              e.target.value === "" ? undefined : parseFloat(e.target.value)
            )
          }
        />
      </div>
    </div>
  )
}

function SectionTitle({
  children,
  hint,
}: {
  children: ReactNode
  hint?: string
}) {
  return (
    <div className="space-y-0.5">
      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {children}
      </h3>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

const RequestProductionDialog = ({
  open,
  onOpenChange,
  casketId,
  casketLabel,
  carpenters,
  painters,
  designers,
  onSuccess,
}: RequestProductionDialogProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [ratesLoaded, setRatesLoaded] = useState(false)

  const [form, setForm] = useState(emptyForm())

  function resetForm() {
    setForm(emptyForm())
  }

  // Default the per-worker rates to the casket's active rates.
  useEffect(() => {
    if (!open || !casketId) return

    let active = true

    fetchCasketActiveRates(casketId)
      .then((data) => {
        if (!active) return
        setForm((prev) => ({
          ...prev,
          carpenter_rate: data.carpenter_rate ?? undefined,
          painter_rate: data.painter_rate ?? undefined,
          designer_rate: data.designer_rate ?? undefined,
        }))
      })
      .catch(() => {
        /* leave the fields blank — the server falls back to the active rates */
      })
      .finally(() => {
        if (active) setRatesLoaded(true)
      })

    return () => {
      active = false
    }
  }, [open, casketId])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()

    if (form.quantity < 1 || !form.deadline) {
      toast.error("Please provide quantity and deadline.")
      return
    }

    try {
      setIsSubmitting(true)

      await requestProduction(casketId, {
        quantity: form.quantity,
        deadline: form.deadline,
        carpenter_id: form.carpenter_id,
        painter_id: form.painter_id,
        designer_id: form.designer_id,
        carpenter_rate: form.carpenter_rate,
        painter_rate: form.painter_rate,
        designer_rate: form.designer_rate,
        is_urgent: form.is_urgent,
        custom_size: form.custom_size || undefined,
        custom_color: form.custom_color || undefined,
        custom_price: form.custom_price,
      })

      toast.success(`${form.quantity} job order(s) created!`)
      onOpenChange(false)
      resetForm()
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(
        axiosError.response?.data?.message || "Failed to request production."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle className="text-lg">Request Production</DialogTitle>
          <DialogDescription>
            Create job orders for the manufacturing team. Rates default to the
            casket's active rates and are locked onto each job order.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
            {/* Casket + schedule */}
            <section className="space-y-4">
              <SectionTitle>Casket</SectionTitle>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">
                  Casket Type
                </Label>
                <Input value={casketLabel} disabled className="bg-muted/40" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground">
                    Quantity
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    max={50}
                    value={form.quantity}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        quantity: parseInt(e.target.value) || 1,
                      })
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground">
                    Deadline
                  </Label>
                  <Input
                    type="date"
                    value={form.deadline}
                    onChange={(e) =>
                      setForm({ ...form, deadline: e.target.value })
                    }
                  />
                </div>
              </div>
            </section>

            {/* Manufacturing rates */}
            <section className="space-y-3 rounded-xl border bg-muted/30 p-4">
              <SectionTitle hint="Prefilled from the casket's active rates. Edit to override for this batch.">
                Manufacturing Rates
              </SectionTitle>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <RateField
                  label="Carpenter"
                  value={form.carpenter_rate}
                  loading={!ratesLoaded}
                  onChange={(value) =>
                    setForm({ ...form, carpenter_rate: value })
                  }
                />
                <RateField
                  label="Painter"
                  value={form.painter_rate}
                  loading={!ratesLoaded}
                  onChange={(value) =>
                    setForm({ ...form, painter_rate: value })
                  }
                />
                <RateField
                  label="Designer"
                  value={form.designer_rate}
                  loading={!ratesLoaded}
                  onChange={(value) =>
                    setForm({ ...form, designer_rate: value })
                  }
                />
              </div>
            </section>

            {/* Workers */}
            <section className="space-y-3">
              <SectionTitle hint="Optional — leave blank to broadcast to the whole team.">
                Assign Workers
              </SectionTitle>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">
                  Carpenter
                </Label>
                <WorkerCombobox
                  options={carpenters}
                  value={form.carpenter_id}
                  onChange={(value) =>
                    setForm({ ...form, carpenter_id: value })
                  }
                  placeholder="Any carpenter"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">
                  Painter
                </Label>
                <WorkerCombobox
                  options={painters}
                  value={form.painter_id}
                  onChange={(value) => setForm({ ...form, painter_id: value })}
                  placeholder="Any painter"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">
                  Designer
                </Label>
                <WorkerCombobox
                  options={designers}
                  value={form.designer_id}
                  onChange={(value) =>
                    setForm({ ...form, designer_id: value })
                  }
                  placeholder="Any designer"
                />
              </div>
            </section>

            {/* Urgency flag */}
            <section className="space-y-2">
              <div className="flex items-center gap-3 rounded-lg bg-muted/50 border border-border p-3">
                <Checkbox
                  id="urgent"
                  checked={form.is_urgent}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, is_urgent: checked })
                  }
                />
                <div>
                  <Label
                    htmlFor="urgent"
                    className="text-sm font-medium cursor-pointer select-none"
                  >
                    Mark as urgent
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Urgent jobs appear first and in red on the worker job pages.
                  </p>
                </div>
              </div>
            </section>

            {/* Customization */}
            <section className="space-y-3">
              <SectionTitle>Customization</SectionTitle>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground">
                    Custom Size
                  </Label>
                  <Input
                    value={form.custom_size}
                    onChange={(e) =>
                      setForm({ ...form, custom_size: e.target.value })
                    }
                    placeholder="e.g. Extra Large"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground">
                    Custom Color
                  </Label>
                  <Input
                    value={form.custom_color}
                    onChange={(e) =>
                      setForm({ ...form, custom_color: e.target.value })
                    }
                    placeholder="e.g. Walnut"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">
                  Custom Price
                </Label>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-muted-foreground">
                    ₱
                  </span>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    inputMode="decimal"
                    className="pl-7 font-mono tabular-nums"
                    value={form.custom_price ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        custom_price: e.target.value
                          ? parseFloat(e.target.value)
                          : undefined,
                      })
                    }
                    placeholder="0.00"
                  />
                </div>
              </div>
            </section>
          </div>

          <DialogFooter className="mx-0 mb-0 border-t bg-muted/30 px-6 py-4 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer"
            >
              {isSubmitting
                ? "Creating…"
                : `Create ${form.quantity} Job${form.quantity === 1 ? "" : "s"}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default RequestProductionDialog
