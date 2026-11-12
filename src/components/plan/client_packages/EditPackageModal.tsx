import React, { useState, useEffect, useMemo } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import {
  Loader2,
  Package,
  Heart,
  Plus,
  X,
  Calendar,
  AlertCircle,
  TrendingUp,
  Save,
} from "lucide-react"
import {
  updateClientPackage,
  fetchServicePackages,
} from "@/services/plan.service"
import { fetchCasketOptions } from "@/services/manufacturing.service"
import {
  PAYMENT_FREQUENCIES,
  type ClientPackage,
  type ServicePackage,
  type ClientPackageDetail,
  type UpdateClientPackageRequest,
  type PaymentFrequency,
} from "@/types/plan.type"
import type { CasketOption } from "@/types/manufacturing.type"

interface Props {
  open: boolean
  clientPackage: ClientPackage | null
  onClose: () => void
  onSuccess: () => void
}

interface BeneficiaryInput {
  id?: number
  name: string
  beneficiary_birthdate: string
  beneficiary_relationship: string
}

type BackendErrors = Record<string, string[]>

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const toLower = (value: string | undefined | null): string =>
  value?.toLowerCase() || ""

const isPaymentFrequency = (v: unknown): v is PaymentFrequency =>
  typeof v === "string" &&
  (PAYMENT_FREQUENCIES as readonly string[]).includes(v)

const formatDateForInput = (dateString: string | null | undefined): string => {
  if (!dateString) return ""
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return dateString
      return ""
    }
    return date.toISOString().split("T")[0]
  } catch {
    return ""
  }
}

const parseDateForInput = (dateString: string | null | undefined): string => {
  if (!dateString) return ""
  try {
    const date = new Date(dateString)
    if (!isNaN(date.getTime())) {
      return date.toISOString().split("T")[0]
    }
    return ""
  } catch {
    return ""
  }
}

const todayISO = () => {
  const d = new Date()
  const tzOffset = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - tzOffset).toISOString().split("T")[0]
}

// Convert snake_case enum value to a pretty label
// e.g. "one_time_payment" -> "One Time Payment"
const formatFrequencyLabel = (value: string): string =>
  value.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())

/** Parse a possibly comma-formatted price into a number. */
const toNumber = (value: unknown): number => {
  if (typeof value === "number") return value
  return Number(String(value ?? "").replace(/,/g, "")) || 0
}

const formatPeso = (value: number | string): string =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
  }).format(toNumber(value))

/** "Wood (Brown, Medium)" — the casket's type with its color and size. */
const casketTypeLabel = (
  type: string,
  color?: string | null,
  size?: string | null
): string => {
  const parts = [color, size].filter(Boolean).join(", ")
  return parts ? `${type} (${parts})` : type
}

const EMPTY_BENEFICIARY: BeneficiaryInput = {
  name: "",
  beneficiary_birthdate: "",
  beneficiary_relationship: "",
}

// ---------------------------------------------------------------------------
// FieldError — inline validation message
// ---------------------------------------------------------------------------

const FieldError = ({ message }: { message?: string }) => {
  if (!message) return null
  return (
    <p className="flex items-start gap-1 text-xs text-red-600 mt-1">
      <AlertCircle className="h-3 w-3 shrink-0 mt-px" />
      <span>{message}</span>
    </p>
  )
}

// ---------------------------------------------------------------------------
// Section — consistent card wrapper used across the form
// ---------------------------------------------------------------------------

const Section = ({
  icon: Icon,
  title,
  description,
  badge,
  action,
  children,
}: {
  icon: React.ElementType
  title: string
  description?: string
  badge?: string
  action?: React.ReactNode
  children: React.ReactNode
}) => (
  <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
    <div className="flex items-center gap-2.5 border-b bg-muted/30 px-4 py-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10">
        <Icon className="h-3.5 w-3.5 text-primary" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold leading-tight">{title}</h3>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      {badge && (
        <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
          {badge}
        </span>
      )}
      {action}
    </div>
    <div className="p-4">{children}</div>
  </section>
)

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const EditPackageModal = ({
  open,
  clientPackage,
  onClose,
  onSuccess,
}: Props) => {
  const [loading, setLoading] = useState(false)
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([])
  const [loadingPackages, setLoadingPackages] = useState(false)

  /* ---------- Casket upgrade ---------- */
  const [casketOptions, setCasketOptions] = useState<CasketOption[]>([])
  const [loadingCaskets, setLoadingCaskets] = useState(false)
  const [selectedCasketId, setSelectedCasketId] = useState<number | null>(null)

  const [backendErrors, setBackendErrors] = useState<BackendErrors>({})

  const [formData, setFormData] = useState<UpdateClientPackageRequest>({
    service_package_id: 0,
    payment_frequency: "monthly",
    payment_start_date: formatDateForInput(new Date().toISOString()),
    installment_term: null,
    beneficiary: null,
  })

  const [hasBeneficiary, setHasBeneficiary] = useState(false)

  // Fetch service packages + casket upgrade options
  const fetchServicePackagesData = async () => {
    try {
      setLoadingPackages(true)
      const data = await fetchServicePackages()
      setServicePackages(data)
    } catch {
      toast.error("Failed to fetch service packages")
    } finally {
      setLoadingPackages(false)
    }
  }

  const fetchCasketOptionsData = async () => {
    try {
      setLoadingCaskets(true)
      const data = await fetchCasketOptions()
      setCasketOptions(data ?? [])
    } catch {
      toast.error("Failed to load caskets")
    } finally {
      setLoadingCaskets(false)
    }
  }

  // Fetch service packages + casket upgrade options when the modal opens
  useEffect(() => {
    if (open) {
      fetchServicePackagesData()
      fetchCasketOptionsData()
    }
  }, [open])

  // Initialize from client package
  useEffect(() => {
    if (clientPackage) {
      const detail: ClientPackageDetail | null =
        clientPackage.details?.[0] ?? null

      const existing = detail?.beneficiary
      const beneficiary: BeneficiaryInput | null = existing
        ? {
            id: existing.id,
            name: existing.name || "",
            beneficiary_birthdate: parseDateForInput(
              existing.beneficiary_birthdate
            ),
            beneficiary_relationship: existing.beneficiary_relationship || "",
          }
        : null

      // Narrow the incoming frequency string to the union
      const rawFrequency = toLower(detail?.payment_frequency)
      const initialFrequency: PaymentFrequency = isPaymentFrequency(
        rawFrequency
      )
        ? rawFrequency
        : "monthly"

      setFormData({
        service_package_id: clientPackage.service_package?.id || 0,
        payment_frequency: initialFrequency,
        payment_start_date: parseDateForInput(detail?.payment_start_date),
        installment_term: detail?.installment_term || null,
        beneficiary,
      })
      setHasBeneficiary(Boolean(beneficiary))
      setBackendErrors({})

      // Preserve the package's current casket as the default selection.
      setSelectedCasketId(clientPackage.casket_id ?? null)
    }
  }, [clientPackage])

  // Currently selected service package
  const selectedPackage = useMemo(
    () => servicePackages.find((p) => p.id === formData.service_package_id),
    [servicePackages, formData.service_package_id]
  )

  // Frequencies offered by the selected package, narrowed to the union
  const availableFrequencies = useMemo<PaymentFrequency[]>(() => {
    const raw = selectedPackage?.available_payment_frequencies ?? []
    const valid = raw.filter(isPaymentFrequency)

    if (import.meta.env.DEV && valid.length !== raw.length) {
      console.warn(
        `Service package ${selectedPackage?.id} has payment frequencies ` +
          `not in the PaymentFrequency union:`,
        raw.filter((f) => !isPaymentFrequency(f))
      )
    }

    return valid
  }, [selectedPackage])

  // If the currently selected frequency is not offered by the new package,
  // auto-switch to the first available one.
  useEffect(() => {
    if (!selectedPackage) return
    if (availableFrequencies.length === 0) return
    if (!availableFrequencies.includes(formData.payment_frequency)) {
      const next = availableFrequencies[0]
      setFormData((prev) => ({
        ...prev,
        payment_frequency: next,
        installment_term:
          next === "one_time_payment" ? null : prev.installment_term,
      }))
    }
  }, [selectedPackage, availableFrequencies, formData.payment_frequency])

  /* ---------- Casket upgrade computation ---------- */
  // Moving to a different service package re-prices the whole package, so the
  // comparison base becomes the new package instead of the current one.
  // Mirrors ClientPlanController::updateClientPackage().
  const servicePackageChanged =
    formData.service_package_id !== 0 &&
    formData.service_package_id !== (clientPackage?.service_package_id ?? 0)

  const carriedCasket = clientPackage?.casket ?? null
  const servicePackageCasket = clientPackage?.service_package?.casket ?? null

  /** The casket the selected package carries before the upgrade. */
  const includedCasket = servicePackageChanged
    ? selectedPackage?.casket ?? null
    : carriedCasket ?? servicePackageCasket
  const includedCasketPrice = toNumber(includedCasket?.price)

  /** True when this client package already carries a better casket. */
  const hasUpgradedCasket = Boolean(
    !servicePackageChanged &&
      carriedCasket &&
      carriedCasket.id !== servicePackageCasket?.id
  )

  const upgradeOptions = casketOptions.filter(
    (c) => toNumber(c.price) > includedCasketPrice
  )
  const selectedUpgrade =
    upgradeOptions.find((c) => c.value === selectedCasketId) ?? null

  const firstDetail = clientPackage?.details?.[0]
  // Package Total — the package's actual current amount, which already
  // includes any earlier casket upgrade.
  const currentPackageTotal = servicePackageChanged
    ? toNumber(selectedPackage?.price)
    : toNumber(firstDetail?.total_amount ?? selectedPackage?.price ?? 0)

  // Additional Package Cost = Upgraded Package Total − Package Total.
  const additionalPackageCost = selectedUpgrade
    ? toNumber(selectedUpgrade.price) - includedCasketPrice
    : 0
  const projectedTotal = currentPackageTotal + additionalPackageCost

  // ---- Field handlers ----
  // Keyed generic so the value type matches the field type.
  const handlePackageChange = <
    K extends keyof Omit<UpdateClientPackageRequest, "beneficiary">
  >(
    name: K,
    value: UpdateClientPackageRequest[K]
  ) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
    clearFieldError(String(name))
  }

  const handleBeneficiaryChange = (
    field: keyof BeneficiaryInput,
    value: string
  ) => {
    clearFieldError(`beneficiary.${field}`)
    setFormData((prev) => {
      const current = prev.beneficiary ?? { ...EMPTY_BENEFICIARY }
      return { ...prev, beneficiary: { ...current, [field]: value } }
    })
  }

  const addBeneficiary = () => {
    setHasBeneficiary(true)
    setFormData((prev) => ({
      ...prev,
      beneficiary: prev.beneficiary ?? { ...EMPTY_BENEFICIARY },
    }))
  }

  const removeBeneficiary = () => {
    setHasBeneficiary(false)
    setFormData((prev) => ({ ...prev, beneficiary: null }))
    setBackendErrors((prev) => {
      const next: BackendErrors = {}
      Object.entries(prev).forEach(([k, v]) => {
        if (!k.startsWith("beneficiary")) next[k] = v
      })
      return next
    })
  }

  const clearFieldError = (field: string) => {
    setBackendErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const hasError = (name: string) => Boolean(backendErrors[name]?.length)

  const fieldClass = (name: string, extra = "") =>
    `h-10 ${hasError(name) ? "border-red-500 focus-visible:ring-red-500" : ""} ${extra}`

  const selectClass = (name: string, extra = "") =>
    `h-10! w-full ${hasError(name) ? "border-red-500 focus-visible:ring-red-500" : ""} ${extra}`

  // ---- Client-side validation (package fields only) ----
  const buildClientErrors = (): BackendErrors => {
    const errors: BackendErrors = {}

    if (formData.service_package_id === 0) {
      errors.service_package_id = ["Please select a service package"]
    }
    if (!formData.payment_frequency) {
      errors.payment_frequency = ["Payment frequency is required"]
    }
    if (!formData.payment_start_date) {
      errors.payment_start_date = ["Payment start date is required"]
    }
    if (
      formData.payment_frequency !== "one_time_payment" &&
      !formData.installment_term
    ) {
      errors.installment_term = ["Please select an installment term"]
    }

    // Beneficiary is optional, but once the section is filled in every field
    // is required — otherwise the backend rejects the save (or a mostly empty
    // object silently removes the existing beneficiary).
    const b = formData.beneficiary
    if (b) {
      if (!b.name.trim()) {
        errors["beneficiary.name"] = ["Beneficiary name is required"]
      }
      if (!b.beneficiary_birthdate) {
        errors["beneficiary.beneficiary_birthdate"] = [
          "Beneficiary birthdate is required",
        ]
      } else if (b.beneficiary_birthdate > todayISO()) {
        errors["beneficiary.beneficiary_birthdate"] = [
          "Beneficiary birthdate must be before today",
        ]
      }
      if (!b.beneficiary_relationship.trim()) {
        errors["beneficiary.beneficiary_relationship"] = [
          "Beneficiary relationship is required",
        ]
      }
    }

    return errors
  }

  const scrollToFirstError = (errors: BackendErrors) => {
    const firstKey = Object.keys(errors)[0]
    if (!firstKey) return

    if (firstKey.startsWith("beneficiary")) {
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(
          "[data-beneficiary-section]"
        )
        el?.scrollIntoView({ behavior: "smooth", block: "center" })
      })
      return
    }

    const el = document.querySelector<HTMLElement>(`[name="${firstKey}"]`)
    el?.scrollIntoView({ behavior: "smooth", block: "center" })
    el?.focus?.()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!clientPackage) return
    setBackendErrors({})

    const clientErrors = buildClientErrors()
    if (Object.keys(clientErrors).length > 0) {
      setBackendErrors(clientErrors)
      toast.error("Please fix the highlighted fields")
      scrollToFirstError(clientErrors)
      return
    }

    const b = formData.beneficiary
    const cleanedBeneficiary =
      b && (b.name || b.beneficiary_birthdate || b.beneficiary_relationship)
        ? b
        : null

    const submitData: UpdateClientPackageRequest = {
      service_package_id: formData.service_package_id,
      payment_frequency: formData.payment_frequency,
      payment_start_date: formData.payment_start_date,
      installment_term:
        formData.payment_frequency === "one_time_payment"
          ? null
          : formData.installment_term,
      beneficiary: cleanedBeneficiary,
      ...(selectedCasketId ? { casket_id: selectedCasketId } : {}),
    }

    try {
      setLoading(true)
      await updateClientPackage(clientPackage.id, submitData)
      toast.success("Package updated successfully")
      onSuccess()
      onClose()
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: BackendErrors
      }>
      const response = axiosError.response?.data
      const status = axiosError.response?.status

      if (status === 422 && response?.errors) {
        const errors = response.errors
        setBackendErrors(errors)
        toast.error(response?.message || "Please fix the highlighted fields")
        scrollToFirstError(errors)
      } else {
        toast.error(
          response?.message ||
            axiosError.message ||
            "Failed to update package"
        )
      }
    } finally {
      setLoading(false)
    }
  }

  // Display helper for package preview section
  const getPaymentFrequencyDisplay = (
    frequencies: readonly string[] | undefined
  ): string => {
    if (!frequencies || frequencies.length === 0) return "N/A"
    return frequencies.map(formatFrequencyLabel).join(", ")
  }

  if (!clientPackage) return null

  const packageName = clientPackage.service_package?.name || "Package"
  const beneficiary = formData.beneficiary ?? EMPTY_BENEFICIARY

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="flex max-h-[92vh] max-w-4xl! flex-col gap-0 overflow-hidden p-0 sm:p-0">
        {/* ---------- Header ---------- */}
        <DialogHeader className="shrink-0 border-b bg-muted/30 px-4 py-5 pr-14 sm:px-6 sm:pr-14">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Package className="h-5 w-5 text-primary" />
            </span>
            <div className="min-w-0 space-y-1">
              <DialogTitle className="text-lg font-semibold tracking-tight">
                Edit Package
              </DialogTitle>
              <DialogDescription>
                Update the plan, casket upgrade, and beneficiary for{" "}
                <span className="font-medium text-foreground">
                  {packageName}
                </span>
                {clientPackage.package_no && (
                  <span className="ml-1.5 font-mono text-xs">
                    ({clientPackage.package_no})
                  </span>
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* ---------- Body ---------- */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-muted/10 px-4 py-5 sm:px-6">
          <form
            id="edit-package-form"
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            {/* ============ Plan details ============ */}
            <Section
              icon={Package}
              title="Plan details"
              description="Service package, billing frequency, and payment start date."
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label
                    htmlFor="service_package_id"
                    className="text-xs font-medium"
                  >
                    Service Package <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={
                      formData.service_package_id
                        ? String(formData.service_package_id)
                        : ""
                    }
                    onValueChange={(value) => {
                      handlePackageChange(
                        "service_package_id",
                        parseInt(value || "0")
                      )
                      // A casket upgrade applies to the current package —
                      // reset it when the service package changes.
                      setSelectedCasketId(null)
                    }}
                  >
                    <SelectTrigger
                      aria-invalid={hasError("service_package_id")}
                      className={selectClass("service_package_id")}
                    >
                      <SelectValue placeholder="Select package">
                        {selectedPackage
                          ? selectedPackage.name
                          : "Select package"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {loadingPackages ? (
                        <SelectItem value="loading" disabled>
                          Loading...
                        </SelectItem>
                      ) : (
                        servicePackages.map((pkg) => (
                          <SelectItem key={pkg.id} value={String(pkg.id)}>
                            <div className="flex items-center justify-between w-full">
                              <span className="truncate">{pkg.name}</span>
                              <span className="ml-2 text-xs text-muted-foreground">
                                ₱{pkg.price.toLocaleString()}
                              </span>
                            </div>
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <FieldError
                    message={backendErrors["service_package_id"]?.[0]}
                  />
                </div>

                {/* Payment Frequency — options driven by selected package */}
                <div className="space-y-2">
                  <Label
                    htmlFor="payment_frequency"
                    className="text-xs font-medium"
                  >
                    Payment Frequency <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.payment_frequency}
                    onValueChange={(value) => {
                      if (!isPaymentFrequency(value)) return
                      handlePackageChange("payment_frequency", value)
                      // Clear installment term when switching to one-time
                      if (value === "one_time_payment") {
                        handlePackageChange("installment_term", null)
                      }
                    }}
                    disabled={
                      !selectedPackage || availableFrequencies.length === 0
                    }
                  >
                    <SelectTrigger
                      aria-invalid={hasError("payment_frequency")}
                      className={selectClass("payment_frequency")}
                    >
                      <SelectValue
                        placeholder={
                          !selectedPackage
                            ? "Select a package first"
                            : availableFrequencies.length === 0
                              ? "No frequencies available"
                              : "Select payment frequency"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {availableFrequencies.length === 0 ? (
                        <SelectItem value="__none" disabled>
                          No payment frequencies available
                        </SelectItem>
                      ) : (
                        availableFrequencies.map((freq) => (
                          <SelectItem key={freq} value={freq}>
                            {formatFrequencyLabel(freq)}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {selectedPackage && (
                    <p className="text-[10px] text-muted-foreground">
                      Available for this package:{" "}
                      <span className="font-medium">
                        {getPaymentFrequencyDisplay(availableFrequencies)}
                      </span>
                    </p>
                  )}
                  <FieldError
                    message={backendErrors["payment_frequency"]?.[0]}
                  />
                </div>

                {/* Installment Term — only for non one-time frequencies */}
                {formData.payment_frequency !== "one_time_payment" && (
                  <div className="space-y-2">
                    <Label
                      htmlFor="installment_term"
                      className="text-xs font-medium"
                    >
                      Installment Term
                    </Label>
                    <Select
                      value={
                        formData.installment_term
                          ? formData.installment_term.toString()
                          : ""
                      }
                      onValueChange={(value) =>
                        handlePackageChange(
                          "installment_term",
                          value ? parseInt(value, 10) : null
                        )
                      }
                    >
                      <SelectTrigger
                        aria-invalid={hasError("installment_term")}
                        className={selectClass("installment_term")}
                      >
                        <SelectValue placeholder="Select term">
                          {formData.installment_term
                            ? `${formData.installment_term} ${
                                formData.installment_term === 1
                                  ? "year"
                                  : "years"
                              }`
                            : null}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5].map((year) => (
                          <SelectItem key={year} value={year.toString()}>
                            {year} {year === 1 ? "year" : "years"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-[10px] text-muted-foreground">
                      Number of years to pay the full amount
                    </p>
                    <FieldError
                      message={backendErrors["installment_term"]?.[0]}
                    />
                  </div>
                )}

                <div className="space-y-2 sm:col-span-2">
                  <Label
                    htmlFor="payment_start_date"
                    className="text-xs font-medium"
                  >
                    Payment Start Date <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="payment_start_date"
                      name="payment_start_date"
                      type="date"
                      value={formData.payment_start_date}
                      onChange={(e) =>
                        handlePackageChange(
                          "payment_start_date",
                          e.target.value
                        )
                      }
                      aria-invalid={hasError("payment_start_date")}
                      className={fieldClass("payment_start_date", "pl-9")}
                    />
                  </div>
                  <FieldError
                    message={backendErrors["payment_start_date"]?.[0]}
                  />
                </div>
              </div>

              {/* Selected package summary */}
              {selectedPackage && (
                <div className="mt-4 rounded-lg border bg-muted/30 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                      Selected package
                    </p>
                    <Badge
                      variant={
                        selectedPackage.status === "active"
                          ? "default"
                          : "secondary"
                      }
                      className="capitalize"
                    >
                      {selectedPackage.status}
                    </Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Price</p>
                      <p className="font-medium tabular-nums">
                        {formatPeso(selectedPackage.price)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Base Price
                      </p>
                      <p className="font-medium tabular-nums">
                        {formatPeso(selectedPackage.base_price)}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-xs text-muted-foreground">
                        Payment frequencies
                      </p>
                      <p className="font-medium">
                        {getPaymentFrequencyDisplay(
                          selectedPackage.available_payment_frequencies
                        )}
                      </p>
                    </div>
                  </div>
                  {selectedPackage.inclusions &&
                    selectedPackage.inclusions.length > 0 && (
                      <div className="mt-3 border-t pt-3">
                        <p className="mb-1.5 text-xs text-muted-foreground">
                          Inclusions
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {selectedPackage.inclusions
                            .slice(0, 5)
                            .map((inc) => (
                              <Badge
                                key={inc.id}
                                variant="secondary"
                                className="text-xs"
                              >
                                {inc.name}
                              </Badge>
                            ))}
                          {selectedPackage.inclusions.length > 5 && (
                            <Badge variant="outline" className="text-xs">
                              +{selectedPackage.inclusions.length - 5} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                </div>
              )}
            </Section>

            {/* ============ Casket upgrade ============ */}
            {selectedPackage && (
              <Section
                icon={TrendingUp}
                title="Casket upgrade"
                description="Swap the included casket for a higher-value one."
                badge="Optional"
              >
                {includedCasket && (
                  <p className="mb-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {hasUpgradedCasket ? "Current casket:" : "Included:"}
                    </span>
                    <span className="font-medium text-foreground">
                      {[includedCasket.color, includedCasket.type]
                        .filter(Boolean)
                        .join(" ")}{" "}
                      Casket
                    </span>
                    <span>• {formatPeso(includedCasketPrice)}</span>
                    {hasUpgradedCasket && (
                      <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium">
                        upgraded
                      </span>
                    )}
                  </p>
                )}

                {loadingCaskets ? (
                  <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-5 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Loading caskets…
                  </div>
                ) : upgradeOptions.length === 0 ? (
                  <p className="rounded-lg border border-dashed px-3 py-4 text-xs text-muted-foreground">
                    No higher-value casket is available for this package.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <p className="text-[10px] text-muted-foreground">
                      Each option shows the casket, its price, and the
                      additional cost it adds to this package.
                    </p>

                    <Select
                      value={
                        selectedUpgrade
                          ? String(selectedUpgrade.value)
                          : "included"
                      }
                      onValueChange={(v) =>
                        setSelectedCasketId(v === "included" ? null : Number(v))
                      }
                    >
                      <SelectTrigger className="h-10 w-full">
                        <SelectValue placeholder="Keep the included casket">
                          {selectedUpgrade
                            ? selectedUpgrade.label
                            : "Keep the included casket"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="included">
                          Keep the included casket
                        </SelectItem>
                        {upgradeOptions.map((c) => {
                          const optionPrice = toNumber(c.price)
                          const optionAdditional =
                            optionPrice - includedCasketPrice

                          return (
                            <SelectItem key={c.value} value={String(c.value)}>
                              <div className="flex w-full items-center justify-between gap-3">
                                <span
                                  className="min-w-0 flex-1 truncate"
                                  title={`${c.type} (${c.color}, ${c.size})`}
                                >
                                  {casketTypeLabel(c.type, c.color, c.size)}
                                </span>
                                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                  {formatPeso(optionPrice)}
                                </span>
                                <span className="shrink-0 text-xs font-medium tabular-nums text-amber-600 dark:text-amber-400">
                                  +{formatPeso(optionAdditional)}
                                </span>
                              </div>
                            </SelectItem>
                          )
                        })}
                      </SelectContent>
                    </Select>

                    <div className="grid grid-cols-1 divide-y overflow-hidden rounded-lg border text-xs sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                      <div className="px-3 py-2">
                        <p className="text-muted-foreground">Package Total</p>
                        <p className="mt-0.5 font-semibold tabular-nums">
                          {formatPeso(currentPackageTotal)}
                        </p>
                      </div>
                      <div className="bg-amber-50/60 px-3 py-2 dark:bg-amber-950/20">
                        <p className="text-muted-foreground">
                          Additional Package Cost
                        </p>
                        <p className="mt-0.5 font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                          +{formatPeso(additionalPackageCost)}
                        </p>
                      </div>
                      <div className="px-3 py-2">
                        <p className="text-muted-foreground">
                          Upgraded Package Total
                        </p>
                        <p className="mt-0.5 font-semibold tabular-nums">
                          {formatPeso(projectedTotal)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </Section>
            )}

            {/* ============ Beneficiary ============ */}
            <Section
              icon={Heart}
              title="Beneficiary"
              description="Optional — the person this plan is used for."
              action={
                hasBeneficiary ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 text-xs text-muted-foreground hover:text-destructive"
                    onClick={removeBeneficiary}
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1 text-xs"
                    onClick={addBeneficiary}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                )
              }
            >
              <div data-beneficiary-section>
                {!hasBeneficiary ? (
                  <div className="rounded-lg border border-dashed p-6 text-center">
                    <Heart className="mx-auto mb-2 h-7 w-7 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      No beneficiary assigned. This is optional.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addBeneficiary}
                      className="mt-3 gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Beneficiary
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="text-xs font-medium">
                        Name <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        value={beneficiary.name}
                        onChange={(e) =>
                          handleBeneficiaryChange("name", e.target.value)
                        }
                        placeholder="e.g., Dela Cruz, Juan, Santos"
                        aria-invalid={hasError("beneficiary.name")}
                        className={`h-10 ${hasError("beneficiary.name") ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                      />
                      <p className="text-[10px] text-muted-foreground">
                        Format:{" "}
                        <span className="font-medium">
                          Lastname, Firstname, Middlename
                        </span>
                      </p>
                      <FieldError
                        message={backendErrors["beneficiary.name"]?.[0]}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs font-medium">
                        Birthdate <span className="text-red-500">*</span>
                      </Label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="date"
                          max={todayISO()}
                          value={beneficiary.beneficiary_birthdate}
                          onChange={(e) =>
                            handleBeneficiaryChange(
                              "beneficiary_birthdate",
                              e.target.value
                            )
                          }
                          aria-invalid={hasError(
                            "beneficiary.beneficiary_birthdate"
                          )}
                          className={`h-10 pl-9 ${hasError("beneficiary.beneficiary_birthdate") ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                        />
                      </div>
                      <FieldError
                        message={
                          backendErrors["beneficiary.beneficiary_birthdate"]?.[0]
                        }
                      />
                    </div>

                    <div className="space-y-2 sm:col-span-2">
                      <Label className="text-xs font-medium">
                        Relationship <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        value={beneficiary.beneficiary_relationship}
                        onChange={(e) =>
                          handleBeneficiaryChange(
                            "beneficiary_relationship",
                            e.target.value
                          )
                        }
                        placeholder="e.g., Spouse, Child, Parent"
                        aria-invalid={hasError(
                          "beneficiary.beneficiary_relationship"
                        )}
                        className={`h-10 ${hasError("beneficiary.beneficiary_relationship") ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                      />
                      <FieldError
                        message={
                          backendErrors["beneficiary.beneficiary_relationship"]?.[0]
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            </Section>
          </form>
        </div>

        {/* ---------- Footer ---------- */}
        <div className="shrink-0 border-t bg-muted/30 px-4 py-4 sm:px-6">
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Changes take effect immediately after saving.
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={loading}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="edit-package-form"
                disabled={loading}
                className="w-full gap-2 sm:w-auto"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default EditPackageModal
