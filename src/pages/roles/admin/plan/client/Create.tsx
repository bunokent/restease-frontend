import React, { useState, useEffect } from "react"
import { useNavigate, Link } from "react-router-dom"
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
} from "lucide-react"
import { createClient, fetchServicePackages } from "@/services/plan.service"
import type { CreateClientRequest, ServicePackage } from "@/types/plan.type"

interface BeneficiaryInput {
  name: string
  beneficiary_birthdate: string
  beneficiary_relationship: string
}

type Step = 1 | 2 | 3

const STORAGE_KEY = 'create_client_form_data'
const STEP_KEY = 'create_client_current_step'

const Create = () => {
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState<Step>(1)
  const [loading, setLoading] = useState(false)
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([])
  const [loadingPackages, setLoadingPackages] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<ServicePackage | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Default form data
  const defaultFormData: CreateClientRequest = {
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
    beneficiaries: [{ name: "", beneficiary_birthdate: "", beneficiary_relationship: "" }],
  }

  const [formData, setFormData] = useState<CreateClientRequest>(() => {
    // Try to load saved data from sessionStorage
    const savedData = sessionStorage.getItem(STORAGE_KEY)
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData)
        // Merge with default to ensure all fields exist
        return { ...defaultFormData, ...parsed }
      } catch {
        return defaultFormData
      }
    }
    return defaultFormData
  })

  // Load saved step
  useEffect(() => {
    const savedStep = sessionStorage.getItem(STEP_KEY)
    if (savedStep) {
      const step = parseInt(savedStep) as Step
      if (step >= 1 && step <= 3) {
        setCurrentStep(step)
      }
    }
  }, [])

  // Save form data to sessionStorage whenever it changes
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(formData))
    } catch (error) {
      console.error('Failed to save form data:', error)
    }
  }, [formData])

  // Save current step
  useEffect(() => {
    try {
      sessionStorage.setItem(STEP_KEY, currentStep.toString())
    } catch (error) {
      console.error('Failed to save step:', error)
    }
  }, [currentStep])

  useEffect(() => {
    fetchServicePackagesData()
  }, [])

  const fetchServicePackagesData = async () => {
    try {
      setLoadingPackages(true)
      const data = await fetchServicePackages()
      setServicePackages(data)
      
      // If a package was previously selected, find and set it
      if (formData.service_package_id > 0) {
        const selectedPkg = data.find(p => p.id === formData.service_package_id) || null
        setSelectedPackage(selectedPkg)
      }
    } catch (error) {
      toast.error("Failed to fetch service packages")
    } finally {
      setLoadingPackages(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target
    
    setFormData(prev => {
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
    setFormData(prev => {
      if (name === "service_package_id") {
        const packageId = value ? parseInt(value) : 0
        const selectedPkg = servicePackages.find(p => p.id === packageId) || null
        setSelectedPackage(selectedPkg)
        
        if (selectedPkg && selectedPkg.available_payment_frequencies?.length > 0) {
          const defaultFrequency = selectedPkg.available_payment_frequencies[0]
          const installmentTerm = defaultFrequency === 'one_time_payment' ? null : prev.installment_term
          
          return { 
            ...prev, 
            service_package_id: packageId,
            mode_of_payment: defaultFrequency,
            installment_term: installmentTerm
          }
        }
        
        return { ...prev, service_package_id: packageId }
      }
      
      if (name === "mode_of_payment") {
        const mode = value as CreateClientRequest['mode_of_payment']
        
        if (mode === "one_time_payment") {
          return { ...prev, mode_of_payment: mode, installment_term: null }
        }
        
        return { ...prev, mode_of_payment: mode }
      }
      
      if (name === "sex") {
        return { ...prev, sex: value as 'male' | 'female' }
      }
      
      if (name === "civil_status") {
        return { ...prev, civil_status: value as 'single' | 'married' | 'widowed' }
      }
      
      return { ...prev, [name]: value }
    })
  }

  const handleBeneficiaryChange = (
    index: number,
    field: keyof BeneficiaryInput,
    value: string
  ) => {
    const updated = [...formData.beneficiaries]
    updated[index] = { ...updated[index], [field]: value }
    setFormData(prev => ({ ...prev, beneficiaries: updated }))
  }

  const addBeneficiary = () => {
    setFormData(prev => ({
      ...prev,
      beneficiaries: [...prev.beneficiaries, { name: "", beneficiary_birthdate: "", beneficiary_relationship: "" }],
    }))
  }

  const removeBeneficiary = (index: number) => {
    if (formData.beneficiaries.length <= 1) {
      toast.warning("At least one beneficiary is required")
      return
    }
    setFormData(prev => ({
      ...prev,
      beneficiaries: prev.beneficiaries.filter((_, i) => i !== index),
    }))
  }

  const validateStep = (step: Step): boolean => {
    switch (step) {
      case 1:
        if (!formData.f_name || !formData.l_name || !formData.dob || !formData.address || !formData.contact_number) {
          toast.error("Please fill in all required client fields")
          return false
        }
        return true
      case 2:
        if (formData.service_package_id === 0) {
          toast.error("Please select a service package")
          return false
        }
        if (!formData.payment_start_date) {
          toast.error("Please select payment start date")
          return false
        }
        if (formData.mode_of_payment !== "one_time_payment" && !formData.installment_term) {
          toast.error("Please enter installment term in years")
          return false
        }
        return true
      case 3:
        for (const beneficiary of formData.beneficiaries) {
          if (!beneficiary.name || !beneficiary.beneficiary_birthdate || !beneficiary.beneficiary_relationship) {
            toast.error("Please fill in all beneficiary fields")
            return false
          }
        }
        return true
      default:
        return false
    }
  }

  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep < 3) {
        setCurrentStep((prev) => (prev + 1) as Step)
      }
    }
  }

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as Step)
    }
  }

  const handleSaveDraft = () => {
    setIsSaving(true)
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(formData))
      sessionStorage.setItem(STEP_KEY, currentStep.toString())
      toast.success("Draft saved successfully")
    } catch (error) {
      toast.error("Failed to save draft")
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateStep(3)) return

    try {
      setLoading(true)
      await createClient(formData)
      // Clear saved data after successful submission
      sessionStorage.removeItem(STORAGE_KEY)
      sessionStorage.removeItem(STEP_KEY)
      toast.success("Client enrolled successfully")
      navigate("/admin/clients")
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || "Failed to enroll client"
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const getAvailableFrequencies = () => {
    if (!selectedPackage) return []
    return selectedPackage.available_payment_frequencies || []
  }

  const isStepComplete = (step: Step): boolean => {
    switch (step) {
      case 1:
        return !!(formData.f_name && formData.l_name && formData.dob && formData.address && formData.contact_number)
      case 2:
        return !!(formData.service_package_id !== 0 && formData.payment_start_date)
      case 3:
        return formData.beneficiaries.every(b => b.name && b.beneficiary_birthdate && b.beneficiary_relationship)
      default:
        return false
    }
  }

  // Check if there's any data saved
  const hasSavedData = () => {
    const savedData = sessionStorage.getItem(STORAGE_KEY)
    if (!savedData) return false
    try {
      const parsed = JSON.parse(savedData)
      return Object.values(parsed).some(val => val !== "" && val !== null && val !== 0)
    } catch {
      return false
    }
  }

  return (
    <div className="container mx-auto py-6 space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
          >
            <Link to="/admin/clients">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              <User className="h-8 w-8 text-blue-600" />
              Create New Client
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Step {currentStep} of 3 - {currentStep === 1 ? "Client Information" : currentStep === 2 ? "Package Details" : "Beneficiaries"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {hasSavedData() && (
            <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
              Draft saved
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSaveDraft}
            disabled={isSaving}
            className="gap-2"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Draft
          </Button>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-between gap-2">
        {[1, 2, 3].map((step) => (
          <div key={step} className="flex-1 flex items-center gap-2">
            <div 
              className={`
                flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-colors cursor-pointer
                ${currentStep === step ? 'bg-blue-600 text-white' : 
                  currentStep > step ? 'bg-green-500 text-white' : 
                  'bg-muted text-muted-foreground hover:bg-muted/80'}
              `}
              onClick={() => {
                if (step < currentStep) {
                  setCurrentStep(step as Step)
                }
              }}
            >
              {currentStep > step ? <Check className="h-4 w-4" /> : step}
            </div>
            <div className={`flex-1 h-1 rounded ${step < 3 ? 'bg-muted' : ''}`}>
              <div 
                className={`h-full rounded transition-all ${
                  currentStep > step ? 'bg-green-500 w-full' : 
                  currentStep === step ? 'bg-blue-600 w-1/2' : 
                  'bg-muted w-0'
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
            {/* Step 1: Client Information */}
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
                        <SelectValue placeholder="Select sex" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                      </SelectContent>
                    </Select>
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
                        <SelectValue placeholder="Select civil status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="single">Single</SelectItem>
                        <SelectItem value="married">Married</SelectItem>
                        <SelectItem value="widowed">Widowed</SelectItem>
                      </SelectContent>
                    </Select>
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
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Package Details */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="service_package_id" className="text-xs font-medium">
                      Service Package <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.service_package_id ? formData.service_package_id.toString() : ""}
                      onValueChange={(value) => handleSelectChange("service_package_id", value || "")}
                    >
                      <SelectTrigger className="h-10 w-full">
                        <SelectValue placeholder="Select a service package" />
                      </SelectTrigger>
                      <SelectContent>
                        {loadingPackages ? (
                          <SelectItem value="loading" disabled>Loading packages...</SelectItem>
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
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="mode_of_payment" className="text-xs font-medium">
                        Mode of Payment <span className="text-red-500">*</span>
                      </Label>
                      <Select
                        value={formData.mode_of_payment}
                        onValueChange={(value) => handleSelectChange("mode_of_payment", value || "")}
                      >
                        <SelectTrigger className="h-10 w-full">
                          <SelectValue placeholder="Select payment mode" />
                        </SelectTrigger>
                        <SelectContent>
                          {getAvailableFrequencies().length > 0 ? (
                            getAvailableFrequencies().map((freq) => (
                              <SelectItem key={freq} value={freq}>
                                {freq.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                              </SelectItem>
                            ))
                          ) : (
                            <>
                              <SelectItem value="monthly">Monthly</SelectItem>
                              <SelectItem value="quarterly">Quarterly</SelectItem>
                              <SelectItem value="annually">Annually</SelectItem>
                              <SelectItem value="one_time_payment">One Time Payment</SelectItem>
                            </>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    {formData.mode_of_payment !== "one_time_payment" && (
                      <div className="space-y-2">
                        <Label htmlFor="installment_term" className="text-xs font-medium">
                          Installment Term (Years) <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="installment_term"
                          name="installment_term"
                          type="number"
                          min="1"
                          max="10"
                          value={formData.installment_term || ""}
                          onChange={handleInputChange}
                          placeholder="e.g., 1, 2, 3"
                          className="h-10"
                        />
                        <p className="text-xs text-muted-foreground">
                          Number of years to pay the full amount
                        </p>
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
                        value={formData.payment_start_date}
                        onChange={handleInputChange}
                        className="h-10"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Beneficiaries */}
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
                            onChange={(e) => handleBeneficiaryChange(index, "name", e.target.value)}
                            placeholder="Enter full name"
                            className="h-9"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">
                            Birthdate <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            type="date"
                            value={beneficiary.beneficiary_birthdate}
                            onChange={(e) => handleBeneficiaryChange(index, "beneficiary_birthdate", e.target.value)}
                            className="h-9"
                          />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label className="text-xs font-medium">
                            Relationship <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            value={beneficiary.beneficiary_relationship}
                            onChange={(e) => handleBeneficiaryChange(index, "beneficiary_relationship", e.target.value)}
                            placeholder="e.g., Spouse, Child, Parent"
                            className="h-9"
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
                  onClick={() => {
                    // Clear saved data when canceling
                    sessionStorage.removeItem(STORAGE_KEY)
                    sessionStorage.removeItem(STEP_KEY)
                    navigate("/admin/clients")
                  }} 
                  className="w-full sm:w-auto"
                  disabled={loading}
                >
                  Cancel
                </Button>
                {currentStep > 1 && (
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={handlePrevious}
                    className="w-full sm:w-auto"
                    disabled={loading}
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
                    disabled={loading || !isStepComplete(3)} 
                    className="w-full sm:w-auto bg-green-600 hover:bg-green-700"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="h-4 w-4 mr-2" />}
                    Enroll Client
                  </Button>
                )}
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default Create