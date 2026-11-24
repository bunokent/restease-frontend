import React, { useState, useEffect, useMemo, useCallback } from "react"
import { useNavigate } from "react-router-dom"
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { toast } from "sonner"
import {
  Loader2,
  Plus,
  X,
  User,
  Heart,
  ArrowLeft,
  Check,
  Save,
  CheckCircle2,
  AlertCircle,
  Package,
  Percent,
  Gift,
} from "lucide-react"
import { createClient, fetchServicePackages } from "@/services/plan.service"
import type { CreateClientRequest, ServicePackage } from "@/types/plan.type"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { CasketPreview } from "@/components/plan/CasketPreview"
import { formatPeso, toNumber } from "@/lib/money"

interface BeneficiaryInput {
  name: string
  beneficiary_birthdate: string
  beneficiary_relationship: string
}

// Laravel 422 error shape: { message: string, errors: { field: string[] } }
type BackendErrors = Record<string, string[]>

const STORAGE_KEY = "create_client_form_data"

const SEX_LABELS: Record<string, string> = {
  male: "Male",
  female: "Female",
}

const CIVIL_STATUS_LABELS: Record<string, string> = {
  single: "Single",
  married: "Married",
  widowed: "Widowed",
}

const PAYMENT_MODE_LABELS: Record<string, string> = {
  monthly: "Monthly",
  one_time_payment: "One-Time Payment",
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Cash",
  gcash: "GCash",
  credit_card: "Credit Card",
  bank_transfer: "Bank Transfer",
}

const labelize = (v: string) =>
  v.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

const todayISO = () => {
  const d = new Date()
  const tzOffset = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - tzOffset).toISOString().split("T")[0]
}

/**
 * Renders the first backend validation error for a given dot-notated field name.
 * Lifted out of the component body so it is not recreated on every render.
 */
const FieldError = ({ name, backendErrors }: { name: string; backendErrors: BackendErrors }) => {
  const msg = backendErrors[name]?.[0]
  if (!msg) return null
  return (
    <p className="flex items-start gap-1 text-xs text-red-600 mt-1">
      <AlertCircle className="h-3 w-3 shrink-0 mt-px" />
      <span>{msg}</span>
    </p>
  )
}

const EMPTY_BENEFICIARY: BeneficiaryInput = {
  name: "",
  beneficiary_birthdate: "",
  beneficiary_relationship: "",
}

const DEFAULT_FORM_DATA: CreateClientRequest = {
  f_name: "",
  l_name: "",
  m_name: null,
  sex: "male",
  dob: "",
  address: "",
  contact_number: "",
  email: null,
  civil_status: "single",
  service_package_id: 0,
  installment_term: null,
  payment_frequency: "monthly",
  initial_payment: {
    payment_method: "cash",
    reference_number: "",
    notes: "",
  },
  beneficiary: null,
}

const Create = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([])
  const [loadingPackages, setLoadingPackages] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<ServicePackage | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)

  const [backendErrors, setBackendErrors] = useState<BackendErrors>({})

  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(() =>
    sessionStorage.getItem(STORAGE_KEY)
  )

  const [showLeaveDialog, setShowLeaveDialog] = useState(false)
  const [pendingNavigate, setPendingNavigate] = useState<string | null>(null)
  const [showPaymentConfirm, setShowPaymentConfirm] = useState(false)

  const [hasBeneficiary, setHasBeneficiary] = useState(false)

  // ---- Init form from draft or defaults ----
  const [formData, setFormData] = useState<CreateClientRequest>(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        return {
          ...DEFAULT_FORM_DATA,
          ...parsed,
          beneficiary: parsed.beneficiary ?? null,
        }
      } catch {
        return DEFAULT_FORM_DATA
      }
    }
    return DEFAULT_FORM_DATA
  })

  useEffect(() => {
    if (formData.beneficiary) setHasBeneficiary(true)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchServicePackagesData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fetchServicePackagesData = async () => {
    try {
      setLoadingPackages(true)
      const data = await fetchServicePackages()
      setServicePackages(data)
      if (formData.service_package_id > 0) {
        const selectedPkg = data.find((p) => p.id === formData.service_package_id) || null
        setSelectedPackage(selectedPkg)
      }
    } catch {
      toast.error("Failed to fetch service packages")
    } finally {
      setLoadingPackages(false)
    }
  }

  // ---- Dirty state ----
  const currentSnapshot = useMemo(() => JSON.stringify(formData), [formData])
  const isDirty = currentSnapshot !== (savedSnapshot ?? JSON.stringify(DEFAULT_FORM_DATA))

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty && !loading) {
        e.preventDefault()
        e.returnValue = ""
      }
    }
    window.addEventListener("beforeunload", handler)
    return () => window.removeEventListener("beforeunload", handler)
  }, [isDirty, loading])

  const clearFieldError = (field: string) => {
    setBackendErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  // ---- Field handlers ----
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target
    clearFieldError(name)
    setFormData((prev) => {
      if (type === "number") {
        return { ...prev, [name]: value ? Number(value) : null }
      }
      if (name === "email" || name === "m_name") {
        return { ...prev, [name]: value.trim() === "" ? null : value }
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
            payment_frequency: defaultFrequency,
            installment_term: installmentTerm,
          }
        }
        return { ...prev, service_package_id: packageId }
      }
      if (name === "payment_frequency") {
        const mode = value as CreateClientRequest["payment_frequency"]
        if (mode === "one_time_payment") {
          return { ...prev, payment_frequency: mode, installment_term: null }
        }
        return { ...prev, payment_frequency: mode }
      }
      if (name === "sex") return { ...prev, sex: value as "male" | "female" }
      if (name === "civil_status") {
        return {
          ...prev,
          civil_status: value as "single" | "married" | "widowed",
        }
      }
      if (name === "installment_term") {
        return { ...prev, installment_term: value ? Number(value) : null }
      }
      return { ...prev, [name]: value }
    })
  }

  // ---- Initial payment handlers ----
  const handleInitialPaymentChange = (
    field: "payment_method" | "reference_number" | "notes",
    value: string
  ) => {
    clearFieldError(`initial_payment.${field}`)
    setFormData((prev) => ({
      ...prev,
      initial_payment: {
        ...prev.initial_payment,
        ...(field === "payment_method"
          ? {
              payment_method:
                value as CreateClientRequest["initial_payment"]["payment_method"],
            }
          : { [field]: value }),
      },
    }))
  }

  // ---- Package pricing (mirrors ServicePackage::effectivePrice on the API) ----
  // All prices are coerced through toNumber because the API may send either a
  // number or a formatted money string.
  const packagePrice = toNumber(selectedPackage?.price)
  const basePrice = toNumber(selectedPackage?.base_price)
  const packageDiscount = toNumber(selectedPackage?.discount)
  const oneTimeDiscount = toNumber(selectedPackage?.one_time_payment_discount)
  const isOneTimePayment = formData.payment_frequency === "one_time_payment"
  // The backend applies the special discount whenever the customer pays in
  // full and the package has one, so the amount charged matches what we show.
  const hasOneTimeDiscount = isOneTimePayment && oneTimeDiscount > 0
  const discountedPrice = hasOneTimeDiscount
    ? Math.round(packagePrice * (1 - oneTimeDiscount / 100) * 100) / 100
    : packagePrice
  const oneTimeSavings = hasOneTimeDiscount
    ? Math.round((packagePrice - discountedPrice) * 100) / 100
    : 0
  const inclusions = selectedPackage?.inclusions ?? []

  // Full amount for one-time plans (after the discount), otherwise the first
  // monthly installment of the regular package price.
  const initialPaymentAmount = useMemo(() => {
    if (isOneTimePayment) {
      return discountedPrice
    }
    const months = (formData.installment_term ?? 1) * 12
    return Math.round((packagePrice / Math.max(1, months)) * 100) / 100
  }, [discountedPrice, packagePrice, isOneTimePayment, formData.installment_term])

  // ---- Beneficiary handlers (single) ----
  const handleBeneficiaryChange = (
    field: keyof BeneficiaryInput,
    value: string
  ) => {
    clearFieldError(`beneficiary.${field}`)
    setFormData((prev) => {
      const current = prev.beneficiary ?? { ...EMPTY_BENEFICIARY }
      return {
        ...prev,
        beneficiary: { ...current, [field]: value },
      }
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

  // ---- Client-side validation (returns a field->messages map, like backend) ----
  const buildClientErrors = (): BackendErrors => {
    const errors: BackendErrors = {}

    if (!formData.f_name) errors.f_name = ["First name is required"]
    if (!formData.l_name) errors.l_name = ["Last name is required"]
    if (!formData.dob) errors.dob = ["Date of birth is required"]
    if (!formData.address) errors.address = ["Address is required"]
    if (!formData.contact_number) errors.contact_number = ["Contact number is required"]

    if (formData.service_package_id === 0) {
      errors.service_package_id = ["Please select a service package"]
    }
    if (
      formData.payment_frequency !== "one_time_payment" &&
      !formData.installment_term
    ) {
      errors.installment_term = ["Please select installment term"]
    }
    if (!formData.initial_payment.payment_method) {
      errors["initial_payment.payment_method"] = ["Please select a payment method"]
    }

    const b = formData.beneficiary
    if (b && (b.name || b.beneficiary_birthdate || b.beneficiary_relationship)) {
      if (!b.name) errors["beneficiary.name"] = ["Beneficiary name is required"]
      if (!b.beneficiary_birthdate) {
        errors["beneficiary.beneficiary_birthdate"] = [
          "Beneficiary birthdate is required",
        ]
      } else if (b.beneficiary_birthdate > todayISO()) {
        errors["beneficiary.beneficiary_birthdate"] = [
          "Birthdate cannot be in the future",
        ]
      }
      if (!b.beneficiary_relationship) {
        errors["beneficiary.beneficiary_relationship"] = [
          "Beneficiary relationship is required",
        ]
      }
    }

    return errors
  }

  // Scroll to the first field with an error
  const scrollToFirstError = (errors: BackendErrors) => {
    const firstKey = Object.keys(errors)[0]
    if (!firstKey) return
    const selector = firstKey.startsWith("beneficiary")
      ? "[data-beneficiary-section]"
      : `[name="${firstKey}"]`
    const el = document.querySelector<HTMLElement>(selector)
    el?.scrollIntoView({ behavior: "smooth", block: "center" })
    el?.focus?.()
  }

  // ---- Draft save ----
  const handleSaveDraft = useCallback(() => {
    setIsSaving(true)
    try {
      const snapshot = JSON.stringify(formData)
      sessionStorage.setItem(STORAGE_KEY, snapshot)
      setSavedSnapshot(snapshot)
      setJustSaved(true)
      setTimeout(() => setJustSaved(false), 2000)
      toast.success("Draft saved successfully")
    } catch {
      toast.error("Failed to save draft")
    } finally {
      setIsSaving(false)
    }
  }, [formData])

  const handleClearDraft = () => {
    sessionStorage.removeItem(STORAGE_KEY)
    setSavedSnapshot(null)
    setFormData(DEFAULT_FORM_DATA)
    setSelectedPackage(null)
    setBackendErrors({})
    setHasBeneficiary(false)
    toast.success("Draft cleared")
  }

  // ---- Submit ----
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBackendErrors({})

    const clientErrors = buildClientErrors()
    if (Object.keys(clientErrors).length > 0) {
      setBackendErrors(clientErrors)
      toast.error("Please fix the highlighted fields")
      scrollToFirstError(clientErrors)
      return
    }

    try {
      setLoading(true)

      // Validation passed — show confirmation modal with the initial payment
      // amount before enrolling the client.
      setShowPaymentConfirm(true)
      setLoading(false)
      return
    } catch (error: any) {
      const response = error?.response?.data
      const status = error?.response?.status

      if (status === 422 && response?.errors) {
        const errors: BackendErrors = response.errors
        setBackendErrors(errors)
        toast.error(response?.message || "Please fix the highlighted fields")
        scrollToFirstError(errors)
      } else {
        const message =
          response?.message || error?.message || "Failed to enroll client"
        toast.error(message)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleConfirmCreateClient = async () => {
    setShowPaymentConfirm(false)
    setLoading(true)
    try {
      const payload: CreateClientRequest = {
        ...formData,
        beneficiary:
          formData.beneficiary && formData.beneficiary.name
            ? formData.beneficiary
            : null,
      }
      await createClient(payload)
      sessionStorage.removeItem(STORAGE_KEY)
      toast.success("Client enrolled successfully")
      navigate("/admin/clients")
    } catch (error: any) {
      const response = error?.response?.data
      const status = error?.response?.status

      if (status === 422 && response?.errors) {
        const errors: BackendErrors = response.errors
        setBackendErrors(errors)
        toast.error(response?.message || "Please fix the highlighted fields")
        scrollToFirstError(errors)
      } else {
        const message =
          response?.message || error?.message || "Failed to enroll client"
        toast.error(message)
      }
    } finally {
      setLoading(false)
    }
  }

  // ---- Guarded navigation ----
  const requestNavigate = (to: string) => {
    if (!isDirty) {
      navigate(to)
      return
    }
    setPendingNavigate(to)
    setShowLeaveDialog(true)
  }

  const handleConfirmLeave = (action: "save" | "discard-edits" | "discard-draft") => {
    if (action === "save") {
      sessionStorage.setItem(STORAGE_KEY, currentSnapshot)
      setSavedSnapshot(currentSnapshot)
    } else if (action === "discard-edits") {
      // Nothing to do — leave storage as-is
    } else if (action === "discard-draft") {
      sessionStorage.removeItem(STORAGE_KEY)
      setSavedSnapshot(null)
    }
    setShowLeaveDialog(false)
    if (pendingNavigate) {
      navigate(pendingNavigate)
      setPendingNavigate(null)
    }
  }

  const getAvailableFrequencies = () =>
    selectedPackage?.available_payment_frequencies || []

  // ---- Error helpers ----
  const hasError = (name: string) => Boolean(backendErrors[name]?.length)

  const fieldClass = (name: string, extra = "") =>
    `h-10 ${hasError(name) ? "border-red-500 focus-visible:ring-red-500" : ""} ${extra}`

  const selectClass = (name: string, extra = "") =>
    `h-10! w-full ${hasError(name) ? "border-red-500 focus-visible:ring-red-500" : ""} ${extra}`

  const beneficiary = formData.beneficiary ?? EMPTY_BENEFICIARY

  const {user} = useAuth();

  return (
    <div className="container mx-auto py-6 px-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={() => requestNavigate(`/${user!.active_role}/clients`)}
            aria-label="Back to clients"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              <User className="h-8 w-8 text-blue-600" />
              Create New Client
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Fill in the details below. Beneficiary is optional.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isDirty ? (
            <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2 py-1 rounded">
              Unsaved changes
            </span>
          ) : savedSnapshot ? (
            <span className="text-xs text-green-700 bg-green-50 border border-green-200 px-2 py-1 rounded">
              All changes saved
            </span>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSaveDraft}
            disabled={isSaving || !isDirty}
            className="gap-2"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : justSaved ? (
              <CheckCircle2 className="h-4 w-4 text-green-600" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {justSaved ? "Saved" : "Save Draft"}
          </Button>
          {savedSnapshot && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearDraft}
              className="text-xs text-muted-foreground"
            >
              Clear draft
            </Button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ============== SECTION 1: CLIENT INFORMATION ============== */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-blue-600" />
              Client Information
            </CardTitle>
            <CardDescription>Enter the personal details of the client.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="f_name" className="text-xs font-medium">
                  First Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="f_name"
                  name="f_name"
                  value={formData.f_name}
                  onChange={handleInputChange}
                  placeholder="Enter first name"
                  aria-invalid={hasError("f_name")}
                  className={fieldClass("f_name")}
                />
                <FieldError backendErrors={backendErrors} name="f_name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="l_name" className="text-xs font-medium">
                  Last Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="l_name"
                  name="l_name"
                  value={formData.l_name}
                  onChange={handleInputChange}
                  placeholder="Enter last name"
                  aria-invalid={hasError("l_name")}
                  className={fieldClass("l_name")}
                />
                <FieldError backendErrors={backendErrors} name="l_name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="m_name" className="text-xs font-medium">
                  Middle Name
                </Label>
                <Input
                  id="m_name"
                  name="m_name"
                  value={formData.m_name || ""}
                  onChange={handleInputChange}
                  placeholder="Optional"
                  aria-invalid={hasError("m_name")}
                  className={fieldClass("m_name")}
                />
                <FieldError backendErrors={backendErrors} name="m_name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sex" className="text-xs font-medium">
                  Sex <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.sex}
                  onValueChange={(value) => handleSelectChange("sex", value || "")}
                >
                  <SelectTrigger
                    aria-invalid={hasError("sex")}
                    className={selectClass("sex")}
                  >
                    <SelectValue placeholder="Select sex">
                      {formData.sex ? SEX_LABELS[formData.sex] : null}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                  </SelectContent>
                </Select>
                <FieldError backendErrors={backendErrors} name="sex" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dob" className="text-xs font-medium">
                  Date of Birth <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="dob"
                  name="dob"
                  type="date"
                  value={formData.dob}
                  onChange={handleInputChange}
                  aria-invalid={hasError("dob")}
                  className={fieldClass("dob")}
                />
                <FieldError backendErrors={backendErrors} name="dob" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="civil_status" className="text-xs font-medium">
                  Civil Status <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.civil_status}
                  onValueChange={(value) => handleSelectChange("civil_status", value || "")}
                >
                  <SelectTrigger
                    aria-invalid={hasError("civil_status")}
                    className={selectClass("civil_status")}
                  >
                    <SelectValue placeholder="Select civil status">
                      {formData.civil_status
                        ? CIVIL_STATUS_LABELS[formData.civil_status]
                        : null}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single">Single</SelectItem>
                    <SelectItem value="married">Married</SelectItem>
                    <SelectItem value="widowed">Widowed</SelectItem>
                  </SelectContent>
                </Select>
                <FieldError backendErrors={backendErrors} name="civil_status" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="address" className="text-xs font-medium">
                  Address <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="Enter complete address"
                  aria-invalid={hasError("address")}
                  className={fieldClass("address")}
                />
                <FieldError backendErrors={backendErrors} name="address" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact_number" className="text-xs font-medium">
                  Contact Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="contact_number"
                  name="contact_number"
                  value={formData.contact_number}
                  onChange={handleInputChange}
                  placeholder="Enter contact number"
                  aria-invalid={hasError("contact_number")}
                  className={fieldClass("contact_number")}
                />
                <FieldError backendErrors={backendErrors} name="contact_number" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="text-xs font-medium">
                  Email
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email || ""}
                  onChange={handleInputChange}
                  placeholder="Enter email address (optional)"
                  aria-invalid={hasError("email")}
                  className={fieldClass("email")}
                />
                <FieldError backendErrors={backendErrors} name="email" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ============== SECTION 2: PACKAGE DETAILS ============== */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-blue-600" />
              Package Details
            </CardTitle>
            <CardDescription>
              Select the service package and payment terms.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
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
                <SelectTrigger
                  aria-invalid={hasError("service_package_id")}
                  className={selectClass("service_package_id")}
                >
                  <SelectValue placeholder="Select a service package">
                    {selectedPackage
                      ? `${selectedPackage.name} - ₱${selectedPackage.price.toLocaleString()}`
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
                        {pkg.name} - ₱{pkg.price.toLocaleString()}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {selectedPackage && !hasError("service_package_id") && (
                <p className="text-xs text-muted-foreground mt-1">
                  {selectedPackage.description}
                </p>
              )}
              {selectedPackage?.casket && (
                <CasketPreview casket={selectedPackage.casket} />
              )}
              <FieldError backendErrors={backendErrors} name="service_package_id" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="payment_frequency" className="text-xs font-medium">
                  Payment Frequency <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.payment_frequency}
                  onValueChange={(value) =>
                    handleSelectChange("payment_frequency", value || "")
                  }
                >
                  <SelectTrigger
                    aria-invalid={hasError("payment_frequency")}
                    className={selectClass("payment_frequency")}
                  >
                    <SelectValue placeholder="Select payment mode">
                      {formData.payment_frequency
                        ? PAYMENT_MODE_LABELS[formData.payment_frequency] ??
                          labelize(formData.payment_frequency)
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
                        <SelectItem value="one_time_payment">
                          One-Time Payment
                        </SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
                <FieldError backendErrors={backendErrors} name="payment_frequency" />
              </div>

              {formData.payment_frequency !== "one_time_payment" && (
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
                    <SelectTrigger
                      aria-invalid={hasError("installment_term")}
                      className={selectClass("installment_term")}
                    >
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
                  <FieldError backendErrors={backendErrors} name="installment_term" />
                </div>
              )}

            </div>

            {/* Selected package summary: pricing, discounts and inclusions */}
            {selectedPackage && (
              <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                  <div>
                    <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                      Package Price
                    </p>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <p className="text-xl font-semibold tabular-nums text-foreground">
                        {formatPeso(packagePrice)}
                      </p>
                      {basePrice > 0 && basePrice !== packagePrice && (
                        <span className="text-xs text-muted-foreground line-through">
                          {formatPeso(basePrice)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    {basePrice > 0 && packageDiscount > 0 && (
                      <p>
                        Base price {formatPeso(basePrice)} · Package discount{" "}
                        {packageDiscount}%
                      </p>
                    )}
                    {selectedPackage.includes_cremation && (
                      <p className="mt-0.5">Cremation included</p>
                    )}
                  </div>
                </div>

                {hasOneTimeDiscount && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-50/70 p-3 dark:bg-emerald-950/20">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-2">
                        <Percent className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <div>
                          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            One-Time Payment Special — {oneTimeDiscount}% off
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            Pay in full and save {formatPeso(oneTimeSavings)} on
                            this package.
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] text-muted-foreground">
                          Amount to pay
                        </p>
                        <p className="text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                          {formatPeso(discountedPrice)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold text-foreground">
                    <Gift className="h-3.5 w-3.5 text-primary" />
                    Inclusions ({inclusions.length})
                  </h4>
                  {inclusions.length > 0 ? (
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {inclusions.map((inclusion) => (
                        <li
                          key={inclusion.id}
                          className="flex items-start gap-2 rounded-md border bg-card px-2.5 py-2"
                        >
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-500" />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-card-foreground">
                              {inclusion.name}
                            </p>
                            {inclusion.description && (
                              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                                {inclusion.description}
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      No inclusions listed for this package.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Initial payment — collected on enrollment */}
            <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <Label className="text-xs font-medium">
                    Initial Payment <span className="text-red-500">*</span>
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    {formData.payment_frequency === "one_time_payment"
                      ? "Full payment is required upon enrollment."
                      : "No downpayment — one month is required upon enrollment."}{" "}
                    Payment start date is set to today.
                  </p>
                </div>
                <p className="shrink-0 text-lg font-semibold tabular-nums">
                  {formatPeso(initialPaymentAmount, 2)}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="initial_payment_method" className="text-xs font-medium">
                    Payment Method <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.initial_payment.payment_method}
                    onValueChange={(value) =>
                      handleInitialPaymentChange("payment_method", value || "cash")
                    }
                  >
                    <SelectTrigger
                      aria-invalid={hasError("initial_payment.payment_method")}
                      className={selectClass("initial_payment.payment_method")}
                    >
                      <SelectValue placeholder="Select payment method" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError backendErrors={backendErrors} name="initial_payment.payment_method" />
                </div>

                {formData.initial_payment.payment_method !== "cash" && (
                  <div className="space-y-2">
                    <Label htmlFor="initial_reference_number" className="text-xs font-medium">
                      Reference Number
                    </Label>
                    <Input
                      id="initial_reference_number"
                      value={formData.initial_payment.reference_number ?? ""}
                      onChange={(e) =>
                        handleInitialPaymentChange("reference_number", e.target.value)
                      }
                      placeholder="Enter reference number"
                      aria-invalid={hasError("initial_payment.reference_number")}
                      className={fieldClass("initial_payment.reference_number")}
                    />
                    <FieldError backendErrors={backendErrors} name="initial_payment.reference_number" />
                  </div>
                )}

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="initial_payment_notes" className="text-xs font-medium">
                    Notes{" "}
                    <span className="font-normal text-muted-foreground">(optional)</span>
                  </Label>
                  <Input
                    id="initial_payment_notes"
                    value={formData.initial_payment.notes ?? ""}
                    onChange={(e) => handleInitialPaymentChange("notes", e.target.value)}
                    placeholder="Add any payment notes"
                    aria-invalid={hasError("initial_payment.notes")}
                    className={fieldClass("initial_payment.notes")}
                  />
                  <FieldError backendErrors={backendErrors} name="initial_payment.notes" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ============== SECTION 3: BENEFICIARY (OPTIONAL, SINGLE) ============== */}
        <Card data-beneficiary-section>
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-red-500" />
                  Beneficiary
                  <span className="text-xs font-normal text-muted-foreground ml-1">
                    (optional)
                  </span>
                </CardTitle>
                <CardDescription>
                  Add a single beneficiary for this package. You can skip this entirely.
                </CardDescription>
              </div>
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
          </CardHeader>
          <CardContent>
            {!hasBeneficiary ? (
              <div className="rounded-lg border border-dashed p-8 text-center">
                <Heart className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                <p className="text-sm text-muted-foreground">
                  No beneficiary added. This is optional.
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
                    <FieldError backendErrors={backendErrors} name="beneficiary.name" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">
                      Birthdate <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      type="date"
                      value={beneficiary.beneficiary_birthdate}
                      onChange={(e) =>
                        handleBeneficiaryChange(
                          "beneficiary_birthdate",
                          e.target.value
                        )
                      }
                      aria-invalid={hasError("beneficiary.beneficiary_birthdate")}
                      className={`h-9 ${hasError("beneficiary.beneficiary_birthdate") ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                    />
                    <FieldError backendErrors={backendErrors} name="beneficiary.beneficiary_birthdate" />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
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
                      aria-invalid={hasError("beneficiary.beneficiary_relationship")}
                      className={`h-9 ${hasError("beneficiary.beneficiary_relationship") ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                    />
                    <FieldError backendErrors={backendErrors} name="beneficiary.beneficiary_relationship" />
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ============== ACTIONS ============== */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between pb-10">
          <Button
            type="button"
            variant="outline"
            onClick={() => requestNavigate("/admin/clients")}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleSaveDraft}
              disabled={isSaving || !isDirty}
              className="w-full sm:w-auto gap-2"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Draft
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto bg-green-600 hover:bg-green-700"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Check className="h-4 w-4 mr-2" />
              )}
              Enroll Client
            </Button>
          </div>
        </div>
      </form>

      {/* Leave confirmation modal */}
      <AlertDialog open={showLeaveDialog} onOpenChange={setShowLeaveDialog}>
        <AlertDialogContent className="max-w-xl!">
          <AlertDialogHeader>
            <AlertDialogTitle>Unsaved changes</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes on this form. Would you like to save them
              as a draft before leaving?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel
              onClick={() => {
                setShowLeaveDialog(false)
                setPendingNavigate(null)
              }}
            >
              Stay on page
            </AlertDialogCancel>
            <Button
              variant="outline"
              onClick={() => handleConfirmLeave("discard-edits")}
              disabled={!savedSnapshot}
            >
              Discard new edits
            </Button>
            <Button
              variant="outline"
              onClick={() => handleConfirmLeave("discard-draft")}
              className="text-red-600 hover:text-red-700"
            >
              Discard draft
            </Button>
            <AlertDialogAction onClick={() => handleConfirmLeave("save")}>
              Save draft &amp; leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Initial payment confirmation modal */}
      <AlertDialog open={showPaymentConfirm} onOpenChange={setShowPaymentConfirm}>
        <AlertDialogContent className="max-w-sm!">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Initial Payment</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to enroll this client with an initial payment of{" "}
              <span className="font-semibold tabular-nums">
                {formatPeso(initialPaymentAmount, 2)}
              </span>{" "}
              ({isOneTimePayment ? "full payment" : "one month — no downpayment"}).
              The payment start date will be set to today.
              {hasOneTimeDiscount && (
                <span className="mt-2 block text-emerald-700 dark:text-emerald-300">
                  A {oneTimeDiscount}% one-time payment discount was applied
                  (saved {formatPeso(oneTimeSavings, 2)}).
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel onClick={() => setShowPaymentConfirm(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmCreateClient}>
              Confirm Enrollment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default Create