// components/plan/ServicePackageFormDialog.tsx
import { useEffect, useState } from "react"
import { Package } from "lucide-react"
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
import { Checkbox } from "@/components/ui/checkbox"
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
import { getImageUrl } from "@/lib/utils"
import type {
  ServicePackage,
  Casket,
  Inclusion,
  PaymentFrequency,
} from "@/types/service-package.type"
import type { CreateServicePackageRequest } from "@/types/service-package.type.ts"

interface ServicePackageFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  servicePackage?: ServicePackage | null
  caskets: Casket[]
  inclusions: Inclusion[]
  loadingOptions?: boolean
  submitting?: boolean
  onSubmit: (data: CreateServicePackageRequest) => Promise<void> | void
}

interface FormState {
  casket_id: number | null
  includes_cremation: boolean
  name: string
  description: string
  status: "active" | "inactive"
  available_payment_frequencies: PaymentFrequency[]
  base_price: string
  discount: string
  one_time_payment_discount: string
  inclusion_ids: number[]
}

const emptyForm: FormState = {
  casket_id: null,
  includes_cremation: false,
  name: "",
  description: "",
  status: "active",
  available_payment_frequencies: [],
  base_price: "",
  discount: "0",
  one_time_payment_discount: "",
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
      const casketPrice = servicePackage.casket?.price ?? 0
      const storedBasePrice = parsePrice(servicePackage.base_price)
      const storedPrice = parsePrice(servicePackage.price)

      setForm({
        casket_id: servicePackage.casket_id ?? null,
        includes_cremation: servicePackage.includes_cremation ?? false,
        name: servicePackage.name ?? "",
        description: servicePackage.description ?? "",
        status: servicePackage.status ?? "active",
        available_payment_frequencies:
          servicePackage.available_payment_frequencies ?? [],
        base_price: String(Math.max(0, storedBasePrice - casketPrice)),
        discount:
          storedBasePrice > 0
            ? String(Math.max(0, (1 - storedPrice / storedBasePrice) * 100))
            : "0",
        one_time_payment_discount:
          servicePackage.one_time_payment_discount !== null &&
          servicePackage.one_time_payment_discount !== undefined
            ? String(servicePackage.one_time_payment_discount)
            : "",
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

    if (!form.includes_cremation && !form.casket_id) {
      next.casket_id = "Casket is required"
    }
    if (!form.name.trim()) next.name = "Name is required"
    if (!form.description.trim()) next.description = "Description is required"

    if (form.available_payment_frequencies.length === 0) {
      next.available_payment_frequencies =
        "Select at least one payment frequency"
    }

    const basePrice = parseFloat(form.base_price)

    if (!form.base_price || isNaN(basePrice) || basePrice < 0) {
      next.base_price = "Valid base price is required"
    }

    const discount = parseFloat(form.discount)

    if (!form.discount || isNaN(discount) || discount < 0 || discount > 100) {
      next.discount = "Valid discount (0–100%) is required"
    }

    const oneTimeDiscount = parseFloat(form.one_time_payment_discount)

    if (
      form.one_time_payment_discount !== "" &&
      (isNaN(oneTimeDiscount) || oneTimeDiscount < 0 || oneTimeDiscount > 100)
    ) {
      next.one_time_payment_discount =
        "Valid one-time payment discount (0–100%) is required"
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

    const basePrice = parsePrice(form.base_price)
    const discount = parsePrice(form.discount)
    const oneTimeDiscount = parseFloat(form.one_time_payment_discount)
    const selectedCasket = caskets.find((c) => c.id === form.casket_id)
    const casketPrice = selectedCasket?.price ?? 0

    // base_price = casket price + inputted base price
    const storedBasePrice = casketPrice + basePrice
    // price = base_price - discount(percent) → final price after discount
    const price = storedBasePrice * (1 - discount / 100)

    const payload = {
      casket_id: form.casket_id,
      includes_cremation: form.includes_cremation,
      name: form.name.trim(),
      description: form.description.trim(),
      status: form.status,
      available_payment_frequencies: form.available_payment_frequencies,
      price,
      base_price: storedBasePrice,
      discount,
      one_time_payment_discount:
        form.one_time_payment_discount === ""
          ? null
          : oneTimeDiscount,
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

            {/* Selected casket images */}
            {form.casket_id && caskets.length > 0 && (
              <div className="mt-4 space-y-2">
                <Label>Casket Images</Label>
                <div className="grid grid-cols-2 gap-2">
                  {(() => {
                    const selectedCasket = caskets.find(
                      (c) => c.id === form.casket_id
                    )
                    const imagePaths: string[] = []
                    if (selectedCasket?.image_paths?.length) {
                      imagePaths.push(...selectedCasket.image_paths)
                    } else if (selectedCasket?.image_path) {
                      imagePaths.push(selectedCasket.image_path)
                    }
                    if (!selectedCasket || imagePaths.length === 0) {
                      return (
                        <div className="col-span-2 flex h-32 items-center justify-center rounded-lg border border-dashed bg-muted/50">
                          <Package className="h-6 w-6 text-muted-foreground" />
                          <span className="ml-2 text-xs text-muted-foreground">
                            No images available
                          </span>
                        </div>
                      )
                    }
                    return imagePaths.map((src, i) => {
                      const url = getImageUrl(src)
                      return (
                        <div
                          key={i}
                          className="relative aspect-square overflow-hidden rounded-lg border bg-muted"
                        >
                          {url ? (
                            <img
                              src={url}
                              alt={`Casket image ${i + 1}`}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          ) : null}
                          <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-sm font-medium text-white">
                            {i + 1}
                          </span>
                        </div>
                      )
                    })
                  })()}
                </div>
              </div>
            )}

            {/* Includes cremation — when true, no casket is carried by the
                package. The casket field becomes optional. */}
            <div className="space-y-2">
              <Label htmlFor="includes_cremation">Includes cremation</Label>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="includes_cremation"
                  checked={form.includes_cremation}
                  onCheckedChange={(checked) =>
                    update("includes_cremation", checked === true)
                  }
                />
                <span className="text-sm text-muted-foreground">
                  When enabled, this package covers cremation with no casket.
                  The casket field becomes optional.
                </span>
              </div>
              {form.includes_cremation && errors.casket_id && (
                <p className="text-xs text-destructive">{errors.casket_id}</p>
              )}
            </div>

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

            {/* Base Price */}
            <div className="space-y-2">
              <Label htmlFor="base_price">Base Price (₱)</Label>
              <p className="text-xs text-muted-foreground">
                The actual base price of the service package is calculated using
                the casket price plus the inputted base price.
              </p>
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
                <p className="text-sm text-destructive">{errors.base_price}</p>
              )}
            </div>

            {/* Discount */}
            <div className="space-y-2">
              <Label htmlFor="discount">Discount (%)</Label>
              <p className="text-xs text-muted-foreground">
                Percentage taken off the actual base price to get the final
                package price.
              </p>
              <Input
                id="discount"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={form.discount}
                onChange={(e) => update("discount", e.target.value)}
                placeholder="0"
              />
              {errors.discount && (
                <p className="text-sm text-destructive">{errors.discount}</p>
              )}
            </div>

            {/* One-Time Payment Discount */ }
            <div className="space-y-2">
              <Label htmlFor="one_time_payment_discount">
                One-Time Payment Discount (%)
              </Label>
              <p className="text-xs text-muted-foreground">
                Extra discount applied only when the customer pays via
                <b>one-time payment</b>. Leave empty for none.
              </p>
              <Input
                id="one_time_payment_discount"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={form.one_time_payment_discount}
                onChange={(e) =>
                  update("one_time_payment_discount", e.target.value)
                }
                placeholder="0"
              />
              {errors.one_time_payment_discount && (
                <p className="text-sm text-destructive">
                  {errors.one_time_payment_discount}
                </p>
              )}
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
