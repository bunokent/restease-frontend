// components/plan/ServicePackageFormDialog.tsx
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import CasketSelect from "./CasketSelect"
import PaymentFrequencySelect from "./PaymentFrequencySelect"
import InclusionMultiSelect from "./InclusionMultiSelect"
import type {
  CreateServicePackageRequest,
  UpdateServicePackageRequest,
  ServicePackage,
  Casket,
  Inclusion,
  PaymentFrequency,
} from "@/types/plan.type"

interface ServicePackageFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  servicePackage?: ServicePackage | null
  caskets: Casket[]
  inclusions: Inclusion[]
  loadingOptions?: boolean
  submitting?: boolean
  onSubmit: (
    data: CreateServicePackageRequest | UpdateServicePackageRequest
  ) => Promise<void> | void
}

interface FormState {
  casket_id: number | null
  name: string
  description: string
  status: "active" | "inactive"
  available_payment_frequencies: PaymentFrequency[]
  price: string
  base_price: string
  inclusion_ids: number[]
}

const emptyForm: FormState = {
  casket_id: null,
  name: "",
  description: "",
  status: "active",
  available_payment_frequencies: [],
  price: "",
  base_price: "",
  inclusion_ids: [],
}

const ServicePackageFormDialog = ({
  open,
  onOpenChange,
  servicePackage = null,
  caskets,
  inclusions,
  loadingOptions = false,
  submitting = false,
  onSubmit,
}: ServicePackageFormDialogProps) => {
  const isEdit = Boolean(servicePackage)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})

  /* ─────────── Populate on open ─────────── */

  useEffect(() => {
    if (!open) return

    if (servicePackage) {
      setForm({
        casket_id: servicePackage.casket_id,
        name: servicePackage.name ?? "",
        description: servicePackage.description ?? "",
        status: servicePackage.status ?? "active",
        available_payment_frequencies:
          servicePackage.available_payment_frequencies ?? [],
        price: servicePackage.price?.toString() ?? "",
        base_price: servicePackage.base_price?.toString() ?? "",
        inclusion_ids: servicePackage.inclusions?.map((i) => i.id) ?? [],
      })
    } else {
      setForm({ ...emptyForm })
    }
    setErrors({})
  }, [open, servicePackage])

  /* ─────────── Field updater ─────────── */

  const update = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  /* ─────────── Validation ─────────── */

  const validate = () => {
    const next: Record<string, string> = {}

    if (!form.casket_id) next.casket_id = "Casket is required"
    if (!form.name.trim()) next.name = "Name is required"
    if (!form.description.trim()) next.description = "Description is required"

    if (form.available_payment_frequencies.length === 0) {
      next.available_payment_frequencies =
        "Select at least one payment frequency"
    }

    const price = parseFloat(form.price)
    const basePrice = parseFloat(form.base_price)

    if (!form.price || isNaN(price) || price < 0) {
      next.price = "Valid price is required"
    }
    if (!form.base_price || isNaN(basePrice) || basePrice < 0) {
      next.base_price = "Valid base price is required"
    }
    if (!isNaN(price) && !isNaN(basePrice) && basePrice > price) {
      next.base_price = "Base price must be less than or equal to price"
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  /* ─────────── Submit ─────────── */
  const parsePrice = (value: string | number): number => {
    if (typeof value === "number") return value
    return parseFloat(String(value).replace(/,/g, "")) || 0
  }
  const handleSubmit = async () => {
    if (!validate()) return

    const payload = {
      casket_id: form.casket_id!,
      name: form.name.trim(),
      description: form.description.trim(),
      status: form.status,
      available_payment_frequencies: form.available_payment_frequencies,
      price: parsePrice(form.price),
      base_price: parsePrice(form.base_price),
      inclusion_ids: form.inclusion_ids,
    }
    console.log(
      "📤 Frequencies being sent:",
      JSON.stringify(form.available_payment_frequencies)
    )
    console.log(
      "📤 Index 3 specifically:",
      form.available_payment_frequencies[3]
    )
    console.log(
      "📤 Each item with type:",
      form.available_payment_frequencies.map((f) => `${f} (${typeof f})`)
    )
    try {
      await onSubmit(payload)
    } catch (err: any) {
      if (err?.response?.status === 422 && err.response.data?.errors) {
        const backendErrors: Record<string, string> = {}
        Object.entries(err.response.data.errors).forEach(([k, v]) => {
          backendErrors[k] = Array.isArray(v) ? v[0] : String(v)
        })
        setErrors(backendErrors)
      } else {
        setErrors({
          submit:
            err?.response?.data?.message ??
            err?.message ??
            "Something went wrong. Please try again.",
        })
        console.error("Submit error:", err?.response?.data ?? err)
      }
    }
  }

  /* ─────────── Render ─────────── */

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={[
          // Base sizing — wide on desktop, full-width on mobile
          "w-full sm:max-w-2xl",
          // Fixed max height so it never overflows the viewport
          "max-h-[90vh]",
          // Grid layout: header (auto) | body (1fr) | footer (auto)
          "grid grid-rows-[auto_1fr_auto]",
          // No default padding — we control spacing per-section
          "gap-0 p-0",
          // Prevent overflow on the dialog itself
          "overflow-hidden",
        ].join(" ")}
      >
        {/* ───── Header (sticky-ish, stays at top) ───── */}
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle>
            {isEdit ? "Edit Service Package" : "Create Service Package"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the details of this service package."
              : "Fill in the details to create a new service package."}
          </DialogDescription>
        </DialogHeader>

        {/* ───── Body (scrolls when content exceeds height) ───── */}
        <div className="min-h-0 overflow-y-auto">
          <div className="space-y-6 px-6 py-6">
            {/* Casket */}
            <CasketSelect
              caskets={caskets}
              value={form.casket_id}
              onChange={(id) => update("casket_id", id)}
              loading={loadingOptions}
              error={errors.casket_id}
            />

            <Separator />

            {/* Name + Status */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="name">Package Name</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  placeholder="e.g. Premium Memorial Package"
                />
                {errors.name && (
                  <p className="text-sm text-destructive">{errors.name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={form.status}
                  onValueChange={(v) =>
                    update("status", v as FormState["status"])
                  }
                >
                  <SelectTrigger id="status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                placeholder="Describe what this package includes and who it's for..."
                rows={3}
              />
              {errors.description && (
                <p className="text-sm text-destructive">{errors.description}</p>
              )}
            </div>

            <Separator />

            {/* Price + Base Price */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="price">Price (₱)</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.price}
                  onChange={(e) => update("price", e.target.value)}
                  placeholder="150000"
                />
                {errors.price && (
                  <p className="text-sm text-destructive">{errors.price}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="base_price">Base Price (₱)</Label>
                <Input
                  id="base_price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.base_price}
                  onChange={(e) => update("base_price", e.target.value)}
                  placeholder="120000"
                />
                {errors.base_price && (
                  <p className="text-sm text-destructive">
                    {errors.base_price}
                  </p>
                )}
              </div>
            </div>

            <Separator />

            {/* Payment frequencies */}
            <PaymentFrequencySelect
              value={form.available_payment_frequencies}
              onChange={(v) => update("available_payment_frequencies", v)}
              error={errors.available_payment_frequencies}
            />

            <Separator />

            {/* Inclusions */}
            <InclusionMultiSelect
              inclusions={inclusions}
              selectedIds={form.inclusion_ids}
              onChange={(ids) => update("inclusion_ids", ids)}
              loading={loadingOptions}
              error={errors.inclusion_ids}
            />
          </div>
        </div>

        {/* ───── Footer (stays at bottom) ───── */}
        <DialogFooter className="border-t bg-muted/30 px-6 py-4">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting
              ? "Saving..."
              : isEdit
                ? "Save Changes"
                : "Create Package"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ServicePackageFormDialog
