import React, { useState, useEffect } from "react"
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
import { toast } from "sonner"
import {
  Loader2,
  Plus,
  X,
  Package,
  Heart,
  AlertCircle,
} from "lucide-react"
import { addPackage, fetchServicePackages } from "@/services/plan.service"
import type { ServicePackage, AddPackageRequest } from "@/types/plan.type"

interface AddPackageModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  clientId: number
  clientName: string
  onSuccess?: () => void
}

interface BeneficiaryInput {
  name: string
  beneficiary_birthdate: string
  beneficiary_relationship: string
}

type BackendErrors = Record<string, string[]>

// ---------- Display maps ----------
const PAYMENT_MODE_LABELS: Record<string, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  annually: "Annually",
  one_time_payment: "One-Time Payment",
}

const labelize = (v: string) =>
  v.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

// Local-date "today" — safe for <input type="date" min/max>
const todayISO = () => {
  const d = new Date()
  const tzOffset = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - tzOffset).toISOString().split("T")[0]
}

const DEFAULT_FORM_DATA: AddPackageRequest = {
  service_package_id: 0,
  quantity: 1,
  installment_term: null,
  mode_of_payment: "monthly",
  payment_start_date: "",
  beneficiaries: [
    { name: "", beneficiary_birthdate: "", beneficiary_relationship: "" },
  ],
}

const AddPackageModal = ({
  open,
  onOpenChange,
  clientId,
  clientName,
  onSuccess,
}: AddPackageModalProps) => {
  const [loading, setLoading] = useState(false)
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([])
  const [loadingPackages, setLoadingPackages] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<ServicePackage | null>(null)
  const [backendErrors, setBackendErrors] = useState<BackendErrors>({})

  const [formData, setFormData] = useState<AddPackageRequest>(DEFAULT_FORM_DATA)

  // Load packages + reset form when opened
  useEffect(() => {
    if (open) {
      fetchServicePackagesData()
      resetForm()
      setBackendErrors({})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const resetForm = () => {
    setFormData(DEFAULT_FORM_DATA)
    setSelectedPackage(null)
  }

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

  // Clear a single backend error when the user edits that field
  const clearFieldError = (field: string) => {
    setBackendErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  // ---------- Handlers ----------

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target
    clearFieldError(name)
    setFormData((prev) => {
      if (type === "number") {
        return { ...prev, [name]: value ? Number(value) : null }
      }
      return { ...prev, [name]: value }
    })
  }

  const handleSelectChange = (name: string, value: string) => {
    clearFieldError(name)
    setFormData((prev) => {
      if (name === "service_package_id") {
        const packageId = value ? parseInt(value) : 0
        const selectedPkg = servicePackages.find((p) => p.id === packageId) || null
        setSelectedPackage(selectedPkg)

        if (selectedPkg && selectedPkg.available_payment_frequencies?.length > 0) {
          const defaultFrequency = selectedPkg.available_payment_frequencies[0]
          const installmentTerm =
            defaultFrequency === "one_time_payment" ? null : prev.installment_term
          return {
            ...prev,
            service_package_id: packageId,
            mode_of_payment: defaultFrequency,
            installment_term: installmentTerm,
          }
        }
        return { ...prev, service_package_id: packageId }
      }

      if (name === "mode_of_payment") {
        const mode = value as AddPackageRequest["mode_of_payment"]
        if (mode === "one_time_payment") {
          return { ...prev, mode_of_payment: mode, installment_term: null }
        }
        return { ...prev, mode_of_payment: mode }
      }

      // installment_term arrives as string from the Select
      if (name === "installment_term") {
        return { ...prev, installment_term: value ? Number(value) : null }
      }

      return { ...prev, [name]: value }
    })
  }

  const handleBeneficiaryChange = (
    index: number,
    field: keyof BeneficiaryInput,
    value: string
  ) => {
    clearFieldError(`beneficiaries.${index}.${field}`)
    setFormData((prev) => {
      const updated = [...prev.beneficiaries]
      updated[index] = { ...updated[index], [field]: value }
      return { ...prev, beneficiaries: updated }
    })
  }

  const addBeneficiary = () => {
    setFormData((prev) => ({
      ...prev,
      beneficiaries: [
        ...prev.beneficiaries,
        { name: "", beneficiary_birthdate: "", beneficiary_relationship: "" },
      ],
    }))
  }

  const removeBeneficiary = (index: number) => {
    if (formData.beneficiaries.length <= 1) {
      toast.warning("At least one beneficiary is required")
      return
    }
    setFormData((prev) => ({
      ...prev,
      beneficiaries: prev.beneficiaries.filter((_, i) => i !== index),
    }))
    // Beneficiary indices shift; wipe all beneficiary errors
    setBackendErrors((prev) => {
      const next: BackendErrors = {}
      Object.entries(prev).forEach(([k, v]) => {
        if (!k.startsWith("beneficiaries.")) next[k] = v
      })
      return next
    })
  }

  // ---------- Client-side validation ----------

  const runClientValidation = (): string | null => {
    if (formData.service_package_id === 0) return "Please select a service package"
    if (!formData.payment_start_date) return "Please select payment start date"
    if (formData.payment_start_date < todayISO()) {
      return "Payment start date cannot be in the past"
    }
    if (
      formData.mode_of_payment !== "one_time_payment" &&
      !formData.installment_term
    ) {
      return "Please select installment term"
    }
    for (const b of formData.beneficiaries) {
      if (!b.name || !b.beneficiary_birthdate || !b.beneficiary_relationship) {
        return "Please fill in all beneficiary fields"
      }
      if (b.beneficiary_birthdate > todayISO()) {
        return "Beneficiary birthdate cannot be in the future"
      }
    }
    return null
  }

  // ---------- Submit ----------

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBackendErrors({})

    const clientError = runClientValidation()
    if (clientError) {
      toast.error(clientError)
      return
    }

    try {
      setLoading(true)
      await addPackage(clientId, formData)
      toast.success("Package added successfully")
      onSuccess?.()
      resetForm()
      onOpenChange(false)
    } catch (error: any) {
      const response = error?.response?.data
      const status = error?.response?.status

      if (status === 422 && response?.errors) {
        setBackendErrors(response.errors)
        toast.error(response?.message || "Please fix the highlighted fields")
      } else {
        toast.error(
          response?.message || error?.message || "Failed to add package"
        )
      }
    } finally {
      setLoading(false)
    }
  }

  // ---------- Derived ----------

  const getAvailableFrequencies = () =>
    selectedPackage?.available_payment_frequencies || []

  const FieldError = ({ name }: { name: string }) => {
    const msg = backendErrors[name]?.[0]
    if (!msg) return null
    return (
      <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
        <AlertCircle className="h-3 w-3 shrink-0" />
        {msg}
      </p>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl! max-h-[90vh] flex flex-col overflow-hidden p-0 sm:p-0">
        {/* Header */}
        <div className="shrink-0 border-b px-4 pt-6 pb-4 sm:px-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-xl font-semibold tracking-tight sm:text-2xl">
              <Package className="h-5 w-5 text-blue-600" />
              Add New Package
            </DialogTitle>
            <DialogDescription className="mt-1 sm:mt-1.5">
              Enroll a new package for{" "}
              <span className="font-medium text-foreground">{clientName}</span>
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* ============ Package Information ============ */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Package className="h-4 w-4" />
                Package Information
              </h4>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Service package */}
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="service_package_id" className="text-xs font-medium">
                    Service Package <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={
                      formData.service_package_id
                        ? formData.service_package_id.toString()
                        : ""
                    }
                    onValueChange={(value) =>
                      handleSelectChange("service_package_id", value || "")
                    }
                  >
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue placeholder="Select a service package">
                        {selectedPackage
                          ? `${selectedPackage.name} — ₱${selectedPackage.price.toLocaleString()}`
                          : null}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {loadingPackages ? (
                        <SelectItem value="loading" disabled>
                          Loading packages...
                        </SelectItem>
                      ) : (
                        servicePackages.map((pkg) => (
                          <SelectItem key={pkg.id} value={pkg.id.toString()}>
                            {pkg.name} — ₱{pkg.price.toLocaleString()}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {selectedPackage && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {selectedPackage.description}
                    </p>
                  )}
                  <FieldError name="service_package_id" />
                </div>

                {/* Quantity */}
                <div className="space-y-2">
                  <Label htmlFor="quantity" className="text-xs font-medium">
                    Quantity <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="quantity"
                    name="quantity"
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={handleInputChange}
                    className="h-10"
                  />
                  <FieldError name="quantity" />
                </div>

                {/* Mode of payment */}
                <div className="space-y-2">
                  <Label htmlFor="mode_of_payment" className="text-xs font-medium">
                    Mode of Payment <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.mode_of_payment}
                    onValueChange={(value) =>
                      handleSelectChange("mode_of_payment", value || "")
                    }
                  >
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue placeholder="Select payment mode">
                        {formData.mode_of_payment
                          ? PAYMENT_MODE_LABELS[formData.mode_of_payment] ??
                            labelize(formData.mode_of_payment)
                          : null}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {getAvailableFrequencies().length > 0 ? (
                        getAvailableFrequencies().map((freq) => (
                          <SelectItem key={freq} value={freq}>
                            {PAYMENT_MODE_LABELS[freq] ?? labelize(freq)}
                          </SelectItem>
                        ))
                      ) : (
                        <>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="quarterly">Quarterly</SelectItem>
                          <SelectItem value="annually">Annually</SelectItem>
                          <SelectItem value="one_time_payment">
                            One-Time Payment
                          </SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                  <FieldError name="mode_of_payment" />
                </div>

                {/* Installment term — dropdown 1..5 */}
                {formData.mode_of_payment !== "one_time_payment" && (
                  <div className="space-y-2">
                    <Label htmlFor="installment_term" className="text-xs font-medium">
                      Installment Term <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={
                        formData.installment_term
                          ? formData.installment_term.toString()
                          : ""
                      }
                      onValueChange={(value) =>
                        handleSelectChange("installment_term", value || "")
                      }
                    >
                      <SelectTrigger className="h-10 w-full">
                        <SelectValue placeholder="Select term">
                          {formData.installment_term
                            ? `${formData.installment_term} ${
                                formData.installment_term === 1 ? "year" : "years"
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
                    <p className="text-xs text-muted-foreground">
                      Number of years to pay the full amount
                    </p>
                    <FieldError name="installment_term" />
                  </div>
                )}

                {/* Payment start date */}
                <div className="space-y-2">
                  <Label htmlFor="payment_start_date" className="text-xs font-medium">
                    Payment Start Date <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="payment_start_date"
                    name="payment_start_date"
                    type="date"
                    min={todayISO()}
                    value={formData.payment_start_date}
                    onChange={handleInputChange}
                    className="h-10"
                  />
                  <FieldError name="payment_start_date" />
                </div>
              </div>
            </div>

            {/* ============ Beneficiaries ============ */}
            <div className="space-y-4 pt-4 border-t">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Heart className="h-4 w-4" />
                  Beneficiaries <span className="text-red-500">*</span>
                </h4>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addBeneficiary}
                  className="h-8 gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>

              <div className="space-y-3">
                {formData.beneficiaries.map((beneficiary, index) => (
                  <div key={index} className="relative rounded-lg border p-4">
                    {formData.beneficiaries.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-2 top-2 h-6 w-6"
                        onClick={() => removeBeneficiary(index)}
                        aria-label="Remove beneficiary"
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label className="text-xs">
                          Name <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          value={beneficiary.name}
                          onChange={(e) =>
                            handleBeneficiaryChange(index, "name", e.target.value)
                          }
                          placeholder="Enter full name"
                          className="h-9"
                        />
                        <FieldError name={`beneficiaries.${index}.name`} />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs">
                          Birthdate <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          type="date"
                          max={todayISO()}
                          value={beneficiary.beneficiary_birthdate}
                          onChange={(e) =>
                            handleBeneficiaryChange(
                              index,
                              "beneficiary_birthdate",
                              e.target.value
                            )
                          }
                          className="h-9"
                        />
                        <FieldError
                          name={`beneficiaries.${index}.beneficiary_birthdate`}
                        />
                      </div>

                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">
                          Relationship <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          value={beneficiary.beneficiary_relationship}
                          onChange={(e) =>
                            handleBeneficiaryChange(
                              index,
                              "beneficiary_relationship",
                              e.target.value
                            )
                          }
                          placeholder="e.g., Spouse, Child, Parent"
                          className="h-9"
                        />
                        <FieldError
                          name={`beneficiaries.${index}.beneficiary_relationship`}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ============ Footer ============ */}
            <div className="flex flex-col-reverse gap-3 pt-4 border-t sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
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
                {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Add Package
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default AddPackageModal