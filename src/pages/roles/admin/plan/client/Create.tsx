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
  ChevronRight,
  ChevronLeft,
  Check,
  Save,
  CheckCircle2,
  AlertCircle,
} from "lucide-react"
import { createClient, fetchServicePackages } from "@/services/plan.service"
import type { CreateClientRequest, ServicePackage } from "@/types/plan.type"

interface BeneficiaryInput {
  name: string
  beneficiary_birthdate: string
  beneficiary_relationship: string
}

type Step = 1 | 2 | 3

// Laravel 422 error shape: { message: string, errors: { field: string[] } }
type BackendErrors = Record<string, string[]>

const STORAGE_KEY = "create_client_form_data"
const STEP_KEY = "create_client_current_step"

// Display labels (value sent to API stays lowercase/snake_case)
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
  quarterly: "Quarterly",
  annually: "Annually",
  one_time_payment: "One-Time Payment",
}

const labelize = (v: string) =>
  v.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

// Returns today's date in local time as YYYY-MM-DD (safe for <input type="date" min>)
const todayISO = () => {
  const d = new Date()
  const tzOffset = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - tzOffset).toISOString().split("T")[0]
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
  quantity: 1,
  installment_term: null,
  mode_of_payment: "monthly",
  payment_start_date: "",
  beneficiaries: [
    { name: "", beneficiary_birthdate: "", beneficiary_relationship: "" },
  ],
}

const Create = () => {
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState<Step>(1)
  const [loading, setLoading] = useState(false)
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([])
  const [loadingPackages, setLoadingPackages] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<ServicePackage | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)

  // Backend field-level errors, cleared on next submit/field change
  const [backendErrors, setBackendErrors] = useState<BackendErrors>({})

  // Track last saved snapshot to compute dirty state
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(() =>
    sessionStorage.getItem(STORAGE_KEY)
  )

  const [showLeaveDialog, setShowLeaveDialog] = useState(false)
  const [pendingNavigate, setPendingNavigate] = useState<string | null>(null)

  // Init form from draft or defaults
  const [formData, setFormData] = useState<CreateClientRequest>(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        return { ...DEFAULT_FORM_DATA, ...JSON.parse(saved) }
      } catch {
        return DEFAULT_FORM_DATA
      }
    }
    return DEFAULT_FORM_DATA
  })

  // Load saved step once
  useEffect(() => {
    const savedStep = sessionStorage.getItem(STEP_KEY)
    if (savedStep) {
      const step = parseInt(savedStep) as Step
      if (step >= 1 && step <= 3) setCurrentStep(step)
    }
  }, [])

  // Fetch service packages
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

  // Warn on browser refresh/close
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

  // Clear a backend error for a given field when the user edits it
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
            mode_of_payment: defaultFrequency,
            installment_term: installmentTerm,
          }
        }
        return { ...prev, service_package_id: packageId }
      }
      if (name === "mode_of_payment") {
        const mode = value as CreateClientRequest["mode_of_payment"]
        if (mode === "one_time_payment") {
          return { ...prev, mode_of_payment: mode, installment_term: null }
        }
        return { ...prev, mode_of_payment: mode }
      }
      if (name === "sex") return { ...prev, sex: value as "male" | "female" }
      if (name === "civil_status") {
        return {
          ...prev,
          civil_status: value as "single" | "married" | "widowed",
        }
      }
      // NEW: installment_term now comes from a Select as a string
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
    // Clear error for this beneficiary's field if it exists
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
    // Clear any errors under this index (indices shift, so just wipe them all)
    setBackendErrors((prev) => {
      const next: BackendErrors = {}
      Object.entries(prev).forEach(([k, v]) => {
        if (!k.startsWith("beneficiaries.")) next[k] = v
      })
      return next
    })
  }

  // ---- Client-side validation (returns message or null) ----
  const stepErrors = (step: Step): string | null => {
    switch (step) {
      case 1:
        if (
          !formData.f_name ||
          !formData.l_name ||
          !formData.dob ||
          !formData.address ||
          !formData.contact_number
        ) {
          return "Please fill in all required client fields"
        }
        return null
      case 2:
        if (formData.service_package_id === 0) return "Please select a service package"
        if (!formData.payment_start_date) return "Please select payment start date"
        // NEW: block past dates
        if (formData.payment_start_date < todayISO()) {
          return "Payment start date cannot be in the past"
        }
        if (
          formData.mode_of_payment !== "one_time_payment" &&
          !formData.installment_term
        ) {
          return "Please select installment term"
        }
        return null
      case 3:
        for (const b of formData.beneficiaries) {
          if (!b.name || !b.beneficiary_birthdate || !b.beneficiary_relationship) {
            return "Please fill in all beneficiary fields"
          }
        }
        return null
      default:
        return null
    }
  }

  const validateStep = (step: Step): boolean => {
    const err = stepErrors(step)
    if (err) {
      toast.error(err)
      return false
    }
    return true
  }

  const handleNext = () => {
    if (validateStep(currentStep) && currentStep < 3) {
      setCurrentStep((prev) => (prev + 1) as Step)
    }
  }

  const handlePrevious = () => {
    if (currentStep > 1) setCurrentStep((prev) => (prev - 1) as Step)
  }

  // ---- Draft save ----
  const handleSaveDraft = useCallback(() => {
    setIsSaving(true)
    try {
      sessionStorage.setItem(STORAGE_KEY, currentSnapshot)
      sessionStorage.setItem(STEP_KEY, currentStep.toString())
      setSavedSnapshot(currentSnapshot)
      setJustSaved(true)
      setTimeout(() => setJustSaved(false), 2000)
      toast.success("Draft saved successfully")
    } catch {
      toast.error("Failed to save draft")
    } finally {
      setIsSaving(false)
    }
  }, [currentSnapshot, currentStep])

  // ---- Submit ----
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBackendErrors({})

    // Client-side checks first
    for (const step of [1, 2, 3] as Step[]) {
      const err = stepErrors(step)
      if (err) {
        toast.error(err)
        setCurrentStep(step)
        return
      }
    }

    try {
      setLoading(true)
      await createClient(formData)
      sessionStorage.removeItem(STORAGE_KEY)
      sessionStorage.removeItem(STEP_KEY)
      toast.success("Client enrolled successfully")
      navigate("/admin/clients")
    } catch (error: any) {
      const response = error?.response?.data
      const status = error?.response?.status

      // Laravel 422 with field errors
      if (status === 422 && response?.errors) {
        const errors: BackendErrors = response.errors
        setBackendErrors(errors)

        // Figure out which step contains the first error so we can jump there
        const firstField = Object.keys(errors)[0]
        const step = stepForField(firstField)
        if (step) setCurrentStep(step)

        // Show a summary toast
        toast.error(response?.message || "Please fix the highlighted fields")
      } else {
        // Generic fallback
        const message =
          response?.message || error?.message || "Failed to enroll client"
        toast.error(message)
      }
    } finally {
      setLoading(false)
    }
  }

  // Maps a Laravel field path to the wizard step that owns it
  const stepForField = (field: string): Step | null => {
    if (
      ["f_name", "l_name", "m_name", "sex", "dob", "address", "contact_number", "email", "civil_status"].includes(field)
    ) {
      return 1
    }
    if (
      ["service_package_id", "quantity", "mode_of_payment", "installment_term", "payment_start_date"].includes(field)
    ) {
      return 2
    }
    if (field.startsWith("beneficiaries")) {
      return 3
    }
    return null
  }

  // ---- Guarded navigation ----
  const requestNavigate = (to: string) => {
    if (!isDirty) {
      clearDraft()
      navigate(to)
      return
    }
    setPendingNavigate(to)
    setShowLeaveDialog(true)
  }

  const clearDraft = () => {
    sessionStorage.removeItem(STORAGE_KEY)
    sessionStorage.removeItem(STEP_KEY)
  }

  const handleConfirmLeave = (saveDraft: boolean) => {
    if (saveDraft) {
      sessionStorage.setItem(STORAGE_KEY, currentSnapshot)
      sessionStorage.setItem(STEP_KEY, currentStep.toString())
    } else {
      clearDraft()
    }
    setShowLeaveDialog(false)
    if (pendingNavigate) {
      navigate(pendingNavigate)
      setPendingNavigate(null)
    }
  }

  const getAvailableFrequencies = () =>
    selectedPackage?.available_payment_frequencies || []

  const isStepComplete = (step: Step): boolean => stepErrors(step) === null

  // Small helper for rendering an inline backend error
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
    <div className="container mx-auto py-6 space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={() => requestNavigate("/admin/clients")}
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
              Step {currentStep} of 3 —{" "}
              {currentStep === 1
                ? "Client Information"
                : currentStep === 2
                ? "Package Details"
                : "Beneficiaries"}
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
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-between gap-2">
        {[1, 2, 3].map((step) => (
          <div key={step} className="flex-1 flex items-center gap-2">
            <button
              type="button"
              className={`
                flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-colors
                ${currentStep === step ? "bg-blue-600 text-white" :
                  currentStep > step ? "bg-green-500 text-white" :
                  "bg-muted text-muted-foreground hover:bg-muted/80"}
                ${step < currentStep ? "cursor-pointer" : "cursor-default"}
              `}
              onClick={() => step < currentStep && setCurrentStep(step as Step)}
              disabled={step > currentStep}
              aria-label={`Go to step ${step}`}
            >
              {currentStep > step ? <Check className="h-4 w-4" /> : step}
            </button>
            <div className={`flex-1 h-1 rounded ${step < 3 ? "bg-muted" : ""}`}>
              <div
                className={`h-full rounded transition-all ${
                  currentStep > step ? "bg-green-500 w-full" :
                  currentStep === step ? "bg-blue-600 w-1/2" :
                  "bg-muted w-0"
                }`}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>
            {currentStep === 1 && "Client Information"}
            {currentStep === 2 && "Package Details"}
            {currentStep === 3 && "Beneficiaries"}
          </CardTitle>
          <CardDescription>
            {currentStep === 1 && "Enter the personal details of the client."}
            {currentStep === 2 && "Select the service package and payment terms."}
            {currentStep === 3 && "Add the beneficiaries for this package."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* ============== STEP 1 ============== */}
            {currentStep === 1 && (
              <div className="space-y-4">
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
                      className="h-10"
                    />
                    <FieldError name="f_name" />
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
                      className="h-10"
                    />
                    <FieldError name="l_name" />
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
                      className="h-10"
                    />
                    <FieldError name="m_name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sex" className="text-xs font-medium">
                      Sex <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.sex}
                      onValueChange={(value) => handleSelectChange("sex", value || "")}
                    >
                      <SelectTrigger className="h-10 w-full">
                        <SelectValue placeholder="Select sex">
                          {formData.sex ? SEX_LABELS[formData.sex] : null}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                      </SelectContent>
                    </Select>
                    <FieldError name="sex" />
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
                      className="h-10"
                    />
                    <FieldError name="dob" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="civil_status" className="text-xs font-medium">
                      Civil Status <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.civil_status}
                      onValueChange={(value) => handleSelectChange("civil_status", value || "")}
                    >
                      <SelectTrigger className="h-10 w-full">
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
                    <FieldError name="civil_status" />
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
                      className="h-10"
                    />
                    <FieldError name="address" />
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
                      className="h-10"
                    />
                    <FieldError name="contact_number" />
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
                      className="h-10"
                    />
                    <FieldError name="email" />
                  </div>
                </div>
              </div>
            )}

            {/* ============== STEP 2 ============== */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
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
                      <SelectTrigger className="h-10 w-full">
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
                    {selectedPackage && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {selectedPackage.description}
                      </p>
                    )}
                    <FieldError name="service_package_id" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              </div>
            )}

            {/* ============== STEP 3 ============== */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-red-500" />
                    <span className="text-sm font-medium">Beneficiaries</span>
                    <span className="text-xs text-muted-foreground">
                      ({formData.beneficiaries.length} added)
                    </span>
                  </div>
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
                </div>

                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                  {formData.beneficiaries.map((beneficiary, index) => (
                    <div key={index} className="relative rounded-lg border p-4">
                      {formData.beneficiaries.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-2 top-2 h-6 w-6"
                          onClick={() => removeBeneficiary(index)}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">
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
                          <Label className="text-xs font-medium">
                            Birthdate <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            type="date"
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
                          <Label className="text-xs font-medium">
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
            )}

            {/* Navigation Buttons */}
            <div className="flex flex-col-reverse gap-3 pt-4 border-t sm:flex-row sm:justify-between">
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => requestNavigate("/admin/clients")}
                  disabled={loading}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                {currentStep > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handlePrevious}
                    disabled={loading}
                    className="w-full sm:w-auto"
                  >
                    <ChevronLeft className="h-4 w-4 mr-2" />
                    Previous
                  </Button>
                )}
              </div>

              <div className="flex gap-3">
                {currentStep < 3 ? (
                  <Button
                    type="button"
                    onClick={handleNext}
                    className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700"
                    disabled={!isStepComplete(currentStep)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                ) : (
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
                )}
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Leave confirmation modal */}
      <AlertDialog open={showLeaveDialog} onOpenChange={setShowLeaveDialog}>
        <AlertDialogContent className="max-w-lg!">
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
            <Button variant="outline" onClick={() => handleConfirmLeave(false)}>
              Leave without saving
            </Button>
            <AlertDialogAction onClick={() => handleConfirmLeave(true)}>
              Save draft &amp; leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default Create