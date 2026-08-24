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
import { Loader2, Plus, X, User, Package, Heart } from "lucide-react"
import { createClient, fetchServicePackages } from "@/services/plan.service"
import type { CreateClientRequest, ServicePackage } from "@/types/plan.type"

interface Props {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

interface BeneficiaryInput {
  name: string
  beneficiary_birthdate: string
  beneficiary_relationship: string
}

const EnrollClientModal = ({ open, onClose, onSuccess }: Props) => {
  const [loading, setLoading] = useState(false)
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([])
  const [loadingPackages, setLoadingPackages] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<ServicePackage | null>(null)

  const [formData, setFormData] = useState<CreateClientRequest>({
    f_name: "",
    l_name: "",
    m_name: null,
    sex: "male",
    dob: "",
    address: "",
    contact_number: "",
    email: null, // ✅ Added email field
    civil_status: "single",
    service_package_id: 0,
    quantity: 1,
    installment_term: null, // ✅ Added installment_term
    mode_of_payment: "monthly",
    payment_start_date: "", // ✅ Changed from start_date
    beneficiaries: [{ name: "", beneficiary_birthdate: "", beneficiary_relationship: "" }],
  })

  useEffect(() => {
    if (open) {
      fetchServicePackagesData()
      // Reset form when modal opens
      resetForm()
    }
  }, [open])

  const resetForm = () => {
    setFormData({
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
    })
    setSelectedPackage(null)
  }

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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target
    
    setFormData(prev => {
      // Handle number inputs
      if (type === "number") {
        return { ...prev, [name]: value ? Number(value) : null }
      }
      // Handle empty strings as null for optional fields
      if (name === "email" || name === "m_name") {
        return { ...prev, [name]: value.trim() === "" ? null : value }
      }
      return { ...prev, [name]: value }
    })
  }

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => {
      // Handle service package selection
      if (name === "service_package_id") {
        const packageId = value ? parseInt(value) : 0
        const selectedPkg = servicePackages.find(p => p.id === packageId) || null
        setSelectedPackage(selectedPkg)
        
        // If a package is selected and has available frequencies
        if (selectedPkg && selectedPkg.available_payment_frequencies.length > 0) {
          // Get the first available frequency as default
          const defaultFrequency = selectedPkg.available_payment_frequencies[0]
          
          // Reset installment_term based on mode
          const installmentTerm = defaultFrequency === 'one_time_payment' ? null : prev.installment_term
          
          return { 
            ...prev, 
            service_package_id: packageId,
            mode_of_payment: defaultFrequency,
            installment_term: installmentTerm
          }
        }
        
        // If no package selected or no frequencies available
        return { 
          ...prev, 
          service_package_id: packageId
        }
      }
      
      // Handle mode of payment change
      if (name === "mode_of_payment") {
        // Cast value to the correct type
        const mode = value as CreateClientRequest['mode_of_payment']
        
        // If mode is one_time_payment, installment_term should be null
        if (mode === "one_time_payment") {
          return { 
            ...prev, 
            mode_of_payment: mode, 
            installment_term: null 
          }
        }
        
        // Keep existing installment_term or default to null
        return { 
          ...prev, 
          mode_of_payment: mode
        }
      }
      
      // Handle other select changes (sex, civil_status, etc.)
      // Cast to the appropriate type based on the field
      if (name === "sex") {
        return { ...prev, sex: value as 'male' | 'female' }
      }
      
      if (name === "civil_status") {
        return { ...prev, civil_status: value as 'single' | 'married' | 'widowed' }
      }
      
      // For any other fields, return as is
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Client validation
    if (!formData.f_name || !formData.l_name || !formData.dob || !formData.address || !formData.contact_number) {
      toast.error("Please fill in all required client fields")
      return
    }

    if (formData.service_package_id === 0) {
      toast.error("Please select a service package")
      return
    }

    if (!formData.payment_start_date) {
      toast.error("Please select payment start date")
      return
    }

    // Validate installment_term if not one_time_payment
    if (formData.mode_of_payment !== "one_time_payment" && !formData.installment_term) {
      toast.error("Please enter installment term in years")
      return
    }

    // Beneficiary validation
    for (const beneficiary of formData.beneficiaries) {
      if (!beneficiary.name || !beneficiary.beneficiary_birthdate || !beneficiary.beneficiary_relationship) {
        toast.error("Please fill in all beneficiary fields")
        return
      }
    }

    try {
      setLoading(true)
      await createClient(formData)
      toast.success("Client enrolled successfully")
      onSuccess()
      resetForm()
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || "Failed to enroll client"
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  // Get available payment frequencies for selected package
  const getAvailableFrequencies = () => {
    if (!selectedPackage) return []
    return selectedPackage.available_payment_frequencies || []
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl! max-h-[90vh] flex flex-col overflow-hidden p-0 sm:p-0">
        {/* Header */}
        <div className="shrink-0 border-b px-4 pt-6 pb-2 sm:px-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-xl font-semibold tracking-tight sm:text-2xl">
              <User className="h-5 w-5 text-blue-600" />
              Enroll New Client
            </DialogTitle>
            <DialogDescription className="mt-1 sm:mt-1.5">
              Fill in the details below to enroll a new client with a service package.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Client Information */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium text-muted-foreground">Client Information</h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="f_name" className="text-xs">First Name *</Label>
                  <Input
                    id="f_name"
                    name="f_name"
                    value={formData.f_name}
                    onChange={handleInputChange}
                    placeholder="Enter first name"
                    className="h-10"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="l_name" className="text-xs">Last Name *</Label>
                  <Input
                    id="l_name"
                    name="l_name"
                    value={formData.l_name}
                    onChange={handleInputChange}
                    placeholder="Enter last name"
                    className="h-10"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="m_name" className="text-xs">Middle Name</Label>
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
                  <Label htmlFor="sex" className="text-xs">Sex *</Label>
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
                  <Label htmlFor="dob" className="text-xs">Date of Birth *</Label>
                  <Input
                    id="dob"
                    name="dob"
                    type="date"
                    value={formData.dob}
                    onChange={handleInputChange}
                    className="h-10"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="civil_status" className="text-xs">Civil Status *</Label>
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
                  <Label htmlFor="address" className="text-xs">Address *</Label>
                  <Input
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="Enter complete address"
                    className="h-10"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact_number" className="text-xs">Contact Number *</Label>
                  <Input
                    id="contact_number"
                    name="contact_number"
                    value={formData.contact_number}
                    onChange={handleInputChange}
                    placeholder="Enter contact number"
                    className="h-10"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-xs">Email</Label>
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

            {/* Package Information */}
            <div className="space-y-4 pt-2 border-t">
              <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Package className="h-4 w-4" />
                Package Information
              </h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="service_package_id" className="text-xs">Service Package *</Label>
                  <Select
                    value={formData.service_package_id ? formData.service_package_id.toString() : ""}
                    onValueChange={(value) => handleSelectChange("service_package_id", value || "")}
                  >
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue placeholder="Select package" />
                    </SelectTrigger>
                    <SelectContent>
                      {loadingPackages ? (
                        <SelectItem value="loading" disabled>Loading...</SelectItem>
                      ) : (
                        servicePackages.map((pkg) => (
                          <SelectItem key={pkg.id} value={pkg.id.toString()}>
                            {pkg.name} - ₱{pkg.price.toLocaleString()}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quantity" className="text-xs">Quantity *</Label>
                  <Input
                    id="quantity"
                    name="quantity"
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={handleInputChange}
                    className="h-10"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mode_of_payment" className="text-xs">Mode of Payment *</Label>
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
                            {freq.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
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
                    <Label htmlFor="installment_term" className="text-xs">Installment Term (Years) *</Label>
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
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="payment_start_date" className="text-xs">Payment Start Date *</Label>
                  <Input
                    id="payment_start_date"
                    name="payment_start_date"
                    type="date"
                    value={formData.payment_start_date}
                    onChange={handleInputChange}
                    className="h-10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Beneficiaries */}
            <div className="space-y-4 pt-2 border-t">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Heart className="h-4 w-4" />
                  Beneficiaries *
                </h4>
                <Button type="button" variant="outline" size="sm" onClick={addBeneficiary} className="h-8 gap-1">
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
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Name *</Label>
                        <Input
                          value={beneficiary.name}
                          onChange={(e) => handleBeneficiaryChange(index, "name", e.target.value)}
                          placeholder="Enter name"
                          className="h-9"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Birthdate *</Label>
                        <Input
                          type="date"
                          value={beneficiary.beneficiary_birthdate}
                          onChange={(e) => handleBeneficiaryChange(index, "beneficiary_birthdate", e.target.value)}
                          className="h-9"
                          required
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">Relationship *</Label>
                        <Input
                          value={beneficiary.beneficiary_relationship}
                          onChange={(e) => handleBeneficiaryChange(index, "beneficiary_relationship", e.target.value)}
                          placeholder="e.g., Spouse, Child, Parent"
                          className="h-9"
                          required
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-col-reverse gap-3 pt-4 border-t sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={onClose} className="w-full sm:w-auto">
                Cancel
              </Button>
              <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Enroll Client
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default EnrollClientModal