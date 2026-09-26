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
} from "lucide-react"
import { createClient, fetchServicePackages } from "@/services/plan.service"
import type { CreateClientRequest, ServicePackage } from "@/types/plan.type"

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
  quarterly: "Quarterly",
  annually: "Annually",
  one_time_payment: "One-Time Payment",
}

const labelize = (v: string) =>
  v.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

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
  payment_frequency: "monthly",
  payment_start_date: "",
  // Beneficiaries now default to empty array (fully optional)
  beneficiaries: [],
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

  // Snapshot of what's currently persisted in storage (null = nothing saved yet)
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(() =>
    sessionStorage.getItem(STORAGE_KEY)
  )

  const [showLeaveDialog, setShowLeaveDialog] = useState(false)
  const [pendingNavigate, setPendingNavigate] = useState<string | null>(null)

  // ---- Init form from draft or defaults ----
  const [formData, setFormData] = useState<CreateClientRequest>(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        return {
          ...DEFAULT_FORM_DATA,
          ...parsed,
          beneficiaries: Array.isArray(parsed.beneficiaries)
            ? parsed.beneficiaries
            : [],
        }
      } catch {
        return DEFAULT_FORM_DATA
      }
    }
    return DEFAULT_FORM_DATA
  })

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

  const handleBeneficiaryChange = (
    index: number,
    field: keyof BeneficiaryInput,
    value: string
  ) => {
    clearFieldError(`beneficiaries.${index}.${field}`)
    setFormData((prev) => {
      const list = prev.beneficiaries ?? []   
      const updated = [...list]
      updated[index] = { ...updated[index], [field]: value }
      return { ...prev, beneficiaries: updated }
    })
  }

  const addBeneficiary = () => {
    setFormData((prev) => ({
      ...prev,
      beneficiaries: [
        ...prev.beneficiaries ?? [],
        { name: "", beneficiary_birthdate: "", beneficiary_relationship: "" },
      ],
    }))
  }

  const removeBeneficiary = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      beneficiaries: (prev.beneficiaries ?? []).filter((_, i) => i !== index),
    }))
    // Clear any errors under this index (indices shift, so wipe them all)
    setBackendErrors((prev) => {
      const next: BackendErrors = {}
      Object.entries(prev).forEach(([k, v]) => {
        if (!k.startsWith("beneficiaries.")) next[k] = v
      })
      return next
    })
  }

  // ---- Client-side validation ----
  const validateForm = (): string | null => {
    if (
      !formData.f_name ||
      !formData.l_name ||
      !formData.dob ||
      !formData.address ||
      !formData.contact_number
    ) {
      return "Please fill in all required client fields"
    }
    if (formData.service_package_id === 0) return "Please select a service package"
    if (!formData.payment_start_date) return "Please select payment start date"
    if (formData.payment_start_date < todayISO()) {
      return "Payment start date cannot be in the past"
    }
    if (
      formData.payment_frequency !== "one_time_payment" &&
      !formData.installment_term
    ) {
      return "Please select installment term"
    }
    // Beneficiaries are now OPTIONAL — only validate if any were added
    for (const b of formData.beneficiaries ?? []) {
      if (!b.name || !b.beneficiary_birthdate || !b.beneficiary_relationship) {
        return "Please complete all beneficiary fields, or remove empty rows"
      }
    }
    return null
  }

  // ---- Draft save (functional) ----
  const handleSaveDraft = useCallback(() => {
    setIsSaving(true)
    try {
      // Persist a normalized snapshot (beneficiaries always an array)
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

  // Manual clear draft (useful for testing / starting over)
  const handleClearDraft = () => {
    sessionStorage.removeItem(STORAGE_KEY)
    setSavedSnapshot(null)
    setFormData(DEFAULT_FORM_DATA)
    setSelectedPackage(null)
    setBackendErrors({})
    toast.success("Draft cleared")
  }

  // ---- Submit ----
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBackendErrors({})

    const err = validateForm()
    if (err) {
      toast.error(err)
      return
    }

    try {
      setLoading(true)
      // Only send beneficiaries if there are any (nullable)
      const payload: CreateClientRequest = {
        ...formData,
        beneficiaries: (formData.beneficiaries?.length ?? 0) > 0 ? formData.beneficiaries : null,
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
      // sessionStorage.removeItem(STORAGE_KEY)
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
      // Throw away only the unsaved edits; keep whatever draft already existed
      // (nothing to do to storage — just leave it as-is)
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
    <div className="container mx-auto py-6 px-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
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
              Fill in the details below. Beneficiaries are optional.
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
                  <SelectTrigger className="h-10! w-full">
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
                  <SelectTrigger className="h-10! w-full">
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
                <SelectTrigger className="h-10! w-full">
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
                <Label htmlFor="payment_frequency" className="text-xs font-medium">
                  Payment Frequency <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.payment_frequency}
                  onValueChange={(value) =>
                    handleSelectChange("payment_frequency", value || "")
                  }
                >
                  <SelectTrigger className="h-10! w-full">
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
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="annually">Annually</SelectItem>
                        <SelectItem value="one_time_payment">
                          One-Time Payment
                        </SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
                <FieldError name="payment_frequency" />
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
                    <SelectTrigger className="h-10! w-full">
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
          </CardContent>
        </Card>

        {/* ============== SECTION 3: BENEFICIARIES (OPTIONAL) ============== */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-red-500" />
                  Beneficiaries
                  <span className="text-xs font-normal text-muted-foreground ml-1">
                    (optional)
                  </span>
                </CardTitle>
                <CardDescription>
                  Add beneficiaries for this package. You can skip this entirely.
                </CardDescription>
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
          </CardHeader>
          <CardContent>
            {formData.beneficiaries?.length === 0 ? (
              <div className="rounded-lg border border-dashed p-8 text-center">
                <Heart className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                <p className="text-sm text-muted-foreground">
                  No beneficiaries added. This is optional.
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
              <div className="space-y-3">
                {formData.beneficiaries?.map((beneficiary, index) => (
                  <div key={index} className="relative rounded-lg border p-4">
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
                          placeholder="e.g., Dela Cruz, Juan, Santos"
                          className="h-9"
                        />
                        <p className="text-[10px] text-muted-foreground">
                          Format: <span className="font-medium">Lastname, Firstname, Middlename</span>
                        </p>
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
              disabled={!savedSnapshot}   // only makes sense if a draft exists
            >
              Discard new edits
            </Button>
            <Button variant="outline" onClick={() => handleConfirmLeave("discard-draft")} className="text-red-600 hover:text-red-700">
              Discard draft
            </Button>
            <AlertDialogAction onClick={() => handleConfirmLeave("save")}>
              Save draft &amp; leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default Create