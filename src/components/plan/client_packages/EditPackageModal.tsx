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
import {
  Loader2,
  Package,
  Heart,
  Plus,
  X,
  Gift,
  Calendar,
  Edit,
  AlertCircle,
} from "lucide-react"
import {
  updateClientPackage,
  fetchServicePackages,
} from "@/services/plan.service"
import {
  PAYMENT_FREQUENCIES,
  type ClientPackage,
  type ServicePackage,
  type ClientPackageDetail,
  type UpdateClientPackageRequest,
  type PaymentFrequency,
} from "@/types/plan.type"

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

const EMPTY_BENEFICIARY: BeneficiaryInput = {
  name: "",
  beneficiary_birthdate: "",
  beneficiary_relationship: "",
}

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
  const [activeTab, setActiveTab] = useState<"package" | "beneficiary">(
    "package"
  )

  const [backendErrors, setBackendErrors] = useState<BackendErrors>({})

  const getFirstDetail = (): ClientPackageDetail | null => {
    if (!clientPackage?.details || clientPackage.details.length === 0)
      return null
    return clientPackage.details[0]
  }

  const [formData, setFormData] = useState<UpdateClientPackageRequest>({
    service_package_id: 0,
    quantity: 1,
    payment_frequency: "monthly",
    payment_start_date: formatDateForInput(new Date().toISOString()),
    installment_term: null,
    beneficiary: null,
  })

  const [hasBeneficiary, setHasBeneficiary] = useState(false)

  // Fetch service packages
  useEffect(() => {
    if (open) {
      fetchServicePackagesData()
    }
  }, [open])

  const fetchServicePackagesData = async () => {
    try {
      setLoadingPackages(true)
      const data = await fetchServicePackages()
      setServicePackages(data)
    } catch (error) {
      toast.error("Failed to fetch service packages")
    } finally {
      setLoadingPackages(false)
    }
  }

  // Initialize from client package
  useEffect(() => {
    if (clientPackage) {
      const detail = getFirstDetail()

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
        // Quantity is fixed at 1 in this modal
        quantity: 1,
        payment_frequency: initialFrequency,
        payment_start_date: parseDateForInput(detail?.payment_start_date),
        installment_term: detail?.installment_term || null,
        beneficiary,
      })
      setHasBeneficiary(Boolean(beneficiary))
      setBackendErrors({})
      setActiveTab("package")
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
      // eslint-disable-next-line no-console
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

  const FieldError = ({ name }: { name: string }) => {
    const msg = backendErrors[name]?.[0]
    if (!msg) return null
    return (
      <p className="flex items-start gap-1 text-xs text-red-600 mt-1">
        <AlertCircle className="h-3 w-3 shrink-0 mt-px" />
        <span>{msg}</span>
      </p>
    )
  }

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

    return errors
  }

  const scrollToFirstError = (errors: BackendErrors) => {
    const firstKey = Object.keys(errors)[0]
    if (!firstKey) return

    if (firstKey.startsWith("beneficiary")) {
      setActiveTab("beneficiary")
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
      // Quantity is fixed at 1
      quantity: 1,
      payment_frequency: formData.payment_frequency,
      payment_start_date: formData.payment_start_date,
      installment_term:
        formData.payment_frequency === "one_time_payment"
          ? null
          : formData.installment_term,
      beneficiary: cleanedBeneficiary,
    }

    try {
      setLoading(true)
      await updateClientPackage(clientPackage.id, submitData)
      toast.success("Package updated successfully")
      onSuccess()
      onClose()
    } catch (error: any) {
      const response = error?.response?.data
      const status = error?.response?.status

      if (status === 422 && response?.errors) {
        const errors: BackendErrors = response.errors
        setBackendErrors(errors)
        toast.error(response?.message || "Please fix the highlighted fields")
        scrollToFirstError(errors)
      } else {
        toast.error(
          response?.message || error?.message || "Failed to update package"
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
      <DialogContent className="max-w-4xl! max-h-[95vh] flex flex-col overflow-hidden p-0 sm:p-0">
        {/* Header */}
        <div className="shrink-0 border-b px-4 pt-6 pb-2 sm:px-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-xl font-semibold tracking-tight sm:text-2xl">
              <Edit className="h-5 w-5 text-blue-600" />
              Edit Package
            </DialogTitle>
            <DialogDescription className="mt-1 sm:mt-1.5">
              Update package details and beneficiary for{" "}
              <span className="font-medium">{packageName}</span>
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Tabs */}
        <div className="shrink-0 border-b px-4 pt-2 sm:px-6">
          <div className="flex gap-1">
            {[
              { id: "package", label: "Package Details", icon: Package },
              { id: "beneficiary", label: "Beneficiary", icon: Heart },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
                {tab.id === "beneficiary" &&
                  Object.keys(backendErrors).some((k) =>
                    k.startsWith("beneficiary")
                  ) && (
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                  )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Package Details Tab */}
            {activeTab === "package" && (
              <div className="space-y-4">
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
                      onValueChange={(value) =>
                        handlePackageChange(
                          "service_package_id",
                          parseInt(value || "0")
                        )
                      }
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
                    <FieldError name="service_package_id" />
                  </div>

                  {/* Payment Frequency — options driven by selected package */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="payment_frequency"
                      className="text-xs font-medium"
                    >
                      Payment Frequency{" "}
                      <span className="text-red-500">*</span>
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
                    <FieldError name="payment_frequency" />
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
                      <FieldError name="installment_term" />
                    </div>
                  )}

                  <div className="space-y-2 sm:col-span-2">
                    <Label
                      htmlFor="payment_start_date"
                      className="text-xs font-medium"
                    >
                      Payment Start Date{" "}
                      <span className="text-red-500">*</span>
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
                    <FieldError name="payment_start_date" />
                  </div>
                </div>

                {/* Package Details Preview */}
                {selectedPackage && (
                  <div className="rounded-lg border bg-muted/30 p-4">
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                      <Gift className="h-4 w-4" />
                      Package Details
                    </h4>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-muted-foreground">Price</p>
                        <p className="font-medium">
                          ₱{selectedPackage.price.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Base Price
                        </p>
                        <p className="font-medium">
                          ₱{selectedPackage.base_price.toLocaleString()}
                        </p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-xs text-muted-foreground">
                          Available Payment Frequencies
                        </p>
                        <p className="font-medium">
                          {getPaymentFrequencyDisplay(
                            selectedPackage.available_payment_frequencies
                          )}
                        </p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-xs text-muted-foreground">Status</p>
                        <Badge
                          variant={
                            selectedPackage.status === "active"
                              ? "default"
                              : "secondary"
                          }
                        >
                          {selectedPackage.status}
                        </Badge>
                      </div>
                    </div>
                    {selectedPackage.inclusions &&
                      selectedPackage.inclusions.length > 0 && (
                        <div className="mt-2 pt-2 border-t">
                          <p className="text-xs text-muted-foreground mb-1">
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
              </div>
            )}

            {/* Beneficiary Tab — unchanged */}
            {activeTab === "beneficiary" && (
              <div className="space-y-4" data-beneficiary-section>
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Heart className="h-4 w-4" />
                    Beneficiary{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </h4>
                  {!hasBeneficiary && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addBeneficiary}
                      className="h-8 gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Beneficiary
                    </Button>
                  )}
                </div>

                {!hasBeneficiary ? (
                  <div className="rounded-lg border border-dashed p-8 text-center">
                    <Heart className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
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
                  <div className="relative rounded-lg border p-4">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-2 top-2 h-6 w-6"
                      onClick={removeBeneficiary}
                      aria-label="Remove beneficiary"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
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
                          className={`h-9 ${hasError("beneficiary.name") ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                        />
                        <p className="text-[10px] text-muted-foreground">
                          Format:{" "}
                          <span className="font-medium">
                            Lastname, Firstname, Middlename
                          </span>
                        </p>
                        <FieldError name="beneficiary.name" />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium">
                          Birthdate <span className="text-red-500">*</span>
                        </Label>
                        <div className="relative">
                          <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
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
                            className={`h-9 pl-8 ${hasError("beneficiary.beneficiary_birthdate") ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                          />
                        </div>
                        <FieldError name="beneficiary.beneficiary_birthdate" />
                      </div>

                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs font-medium">
                          Relationship{" "}
                          <span className="text-red-500">*</span>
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
                          className={`h-9 ${hasError("beneficiary.beneficiary_relationship") ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                        />
                        <FieldError name="beneficiary.beneficiary_relationship" />
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-xs text-muted-foreground">
                  Beneficiary is optional. Leave it empty if not needed.
                </p>
              </div>
            )}

            {/* Footer */}
            <div className="flex flex-col-reverse gap-3 pt-4 border-t sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="w-full sm:w-auto"
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Package className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default EditPackageModal