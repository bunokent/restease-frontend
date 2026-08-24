// components/plan/EditClientModal.tsx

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
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { 
  Loader2, 
  Pencil, 
  Package, 
  Heart, 
  Users, 
  Plus, 
  X,
  Gift
} from "lucide-react"
import { updateClient, fetchServicePackages } from "@/services/plan.service"
import type { Client, ServicePackage } from "@/types/plan.type"

interface Props {
  open: boolean
  client: Client | null
  onClose: () => void
  onSuccess: () => void
}

interface BeneficiaryInput {
  id?: number
  name: string
  beneficiary_birthdate: string
  beneficiary_relationship: string
}

interface PackageInput {
  service_package_id: number
  quantity: number
  mode_of_payment: 'monthly' | 'annually' | 'quarterly' | 'one_time_payment'
  payment_start_date: string
  installment_term: number | null
}

interface FormData {
  f_name: string
  l_name: string
  m_name: string
  sex: 'male' | 'female'
  dob: string
  address: string
  contact_number: string
  civil_status: 'single' | 'married' | 'widowed'
  status: 'active' | 'inactive'
  package: PackageInput
  beneficiaries: BeneficiaryInput[]
}

// Helper function to format date for input (yyyy-MM-dd)
const formatDateForInput = (dateString: string | null | undefined): string => {
  if (!dateString) return ""
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) {
      // Check if it's already in yyyy-MM-dd format
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return dateString
      }
      return ""
    }
    return date.toISOString().split('T')[0]
  } catch {
    return ""
  }
}

// Helper to parse date from various formats
const parseDateForInput = (dateString: string | null | undefined): string => {
  if (!dateString) return ""
  try {
    // Handle "August 21, 2026" format
    const date = new Date(dateString)
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0]
    }
    return ""
  } catch {
    return ""
  }
}

// Helper to safely convert string to lowercase
const toLower = (value: string | undefined | null): string => {
  return value?.toLowerCase() || ""
}

// Helper to capitalize first letter for display
const capitalize = (str: string): string => {
  if (!str) return ""
  return str.charAt(0).toUpperCase() + str.slice(1)
}

const EditClientModal = ({ open, client, onClose, onSuccess }: Props) => {
  const [loading, setLoading] = useState(false)
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([])
  const [loadingPackages, setLoadingPackages] = useState(false)
  const [activeTab, setActiveTab] = useState<'client' | 'package' | 'beneficiaries'>('client')
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Get the first package from the client (API returns packages array with service_package directly)
  const getFirstPackage = (): any => {
    if (!client?.packages || client.packages.length === 0) return null
    return client.packages[0]
  }

  // Get the first detail from the package details array
  const getFirstDetail = (): any => {
    const pkg = getFirstPackage()
    if (!pkg?.details || pkg.details.length === 0) return null
    return pkg.details[0]
  }

  const getPackageData = (): PackageInput => {
    const pkg = getFirstPackage()
    const detail = getFirstDetail()
    
    if (!pkg) {
      return {
        service_package_id: 0,
        quantity: 1,
        mode_of_payment: 'monthly',
        payment_start_date: formatDateForInput(new Date().toISOString()),
        installment_term: null,
      }
    }
    
    return {
      service_package_id: pkg.service_package?.id || 0,
      quantity: pkg.quantity || 1,
      mode_of_payment: (toLower(detail?.mode_of_payment) as 'monthly' | 'annually' | 'quarterly' | 'one_time_payment') || 'monthly',
      payment_start_date: parseDateForInput(detail?.payment_start_date),
      installment_term: detail?.installment_term || null,
    }
  }

  const [formData, setFormData] = useState<FormData>({
    f_name: client?.f_name || "",
    l_name: client?.l_name || "",
    m_name: client?.m_name || "",
    sex: (toLower(client?.sex) as 'male' | 'female') || "male",
    dob: client?.dob || "",
    address: client?.address || "",
    contact_number: client?.contact_number?.replace(/\s/g, '') || "",
    civil_status: (toLower(client?.civil_status) as 'single' | 'married' | 'widowed') || "single",
    status: (toLower(client?.status) as 'active' | 'inactive') || "active",
    package: getPackageData(),
    beneficiaries: [],
  })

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

  // Initialize form data from client
  useEffect(() => {
    if (client) {
      const detail = getFirstDetail()
      
      // Get beneficiaries from the first detail
      const beneficiaries = detail?.beneficiaries?.map((b: any) => ({
        id: b.id,
        name: b.name || "",
        beneficiary_birthdate: parseDateForInput(b.beneficiary_birthdate),
        beneficiary_relationship: b.beneficiary_relationship || "",
      })) || [{ name: "", beneficiary_birthdate: "", beneficiary_relationship: "" }]

      const packageData = getPackageData()

      setFormData({
        f_name: client.f_name || "",
        l_name: client.l_name || "",
        m_name: client.m_name || "",
        sex: (toLower(client.sex) as 'male' | 'female') || "male",
        dob: parseDateForInput(client.dob),
        address: client.address || "",
        contact_number: client.contact_number?.replace(/\s/g, '') || "",
        civil_status: (toLower(client.civil_status) as 'single' | 'married' | 'widowed') || "single",
        status: (toLower(client.status) as 'active' | 'inactive') || "active",
        package: packageData,
        beneficiaries: beneficiaries,
      })
      setErrors({})
    }
  }, [client])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    
    if (name === "contact_number") {
      const digitsOnly = value.replace(/\D/g, '')
      setFormData(prev => ({ ...prev, [name]: digitsOnly }))
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
    }
  }

  const handleSelectChange = (name: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }))
    setErrors(prev => ({ ...prev, [name]: "" }))
  }

  const handlePackageChange = (name: keyof PackageInput, value: string | number | null) => {
    setFormData(prev => ({
      ...prev,
      package: { ...prev.package, [name]: value }
    }))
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

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.f_name?.trim()) newErrors.f_name = "First name is required"
    if (!formData.l_name?.trim()) newErrors.l_name = "Last name is required"
    if (!formData.dob) newErrors.dob = "Date of birth is required"
    if (!formData.address?.trim()) newErrors.address = "Address is required"
    if (!formData.contact_number || formData.contact_number.length < 10) {
      newErrors.contact_number = "Valid contact number is required (min 10 digits)"
    }
    if (formData.package.service_package_id === 0) {
      newErrors.service_package = "Please select a service package"
    }
    if (!formData.package.payment_start_date) {
      newErrors.payment_start_date = "Payment start date is required"
    }

    // Validate beneficiaries
    for (let i = 0; i < formData.beneficiaries.length; i++) {
      const b = formData.beneficiaries[i]
      if (!b.name || !b.beneficiary_birthdate || !b.beneficiary_relationship) {
        newErrors[`beneficiary_${i}`] = "All beneficiary fields are required"
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!client) return

    if (!validateForm()) {
      const firstError = Object.values(errors)[0]
      if (firstError) toast.error(firstError)
      return
    }

    const submitData = {
      f_name: formData.f_name.trim(),
      l_name: formData.l_name.trim(),
      m_name: formData.m_name?.trim() || null,
      sex: formData.sex,
      dob: formData.dob,
      address: formData.address.trim(),
      contact_number: formData.contact_number,
      civil_status: formData.civil_status,
      status: formData.status,
      service_package_id: formData.package.service_package_id,
      quantity: formData.package.quantity,
      mode_of_payment: formData.package.mode_of_payment,
      payment_start_date: formData.package.payment_start_date,
      installment_term: formData.package.installment_term,
      beneficiaries: formData.beneficiaries.map(b => ({
        id: b.id,
        name: b.name,
        beneficiary_birthdate: b.beneficiary_birthdate,
        beneficiary_relationship: b.beneficiary_relationship,
      })),
    }

    try {
      setLoading(true)
      await updateClient(client.id, submitData)
      toast.success("Client updated successfully")
      onSuccess()
    } catch (error: any) {
      console.error("Update error:", error)
      if (error.response?.data?.message) {
        toast.error(error.response.data.message)
      } else if (error.response?.data?.errors) {
        const errors = error.response.data.errors
        const errorMessages = Object.values(errors).flat().join(", ")
        toast.error(`Validation failed: ${errorMessages}`)
      } else {
        toast.error("Failed to update client")
      }
    } finally {
      setLoading(false)
    }
  }

  const selectedPackage = servicePackages.find(p => p.id === formData.package.service_package_id)

  // Helper to get display value for mode of payment
  const getPaymentModeDisplay = (value: string): string => {
    const map: Record<string, string> = {
      'monthly': 'Monthly',
      'quarterly': 'Quarterly',
      'annually': 'Annually',
      'one_time_payment': 'One Time Payment'
    }
    return map[value] || value
  }

  // Helper to get display value for status
  const getStatusDisplay = (value: string): string => {
    return capitalize(value)
  }

  // Helper to get display value for civil status
  const getCivilStatusDisplay = (value: string): string => {
    return capitalize(value)
  }

  // Helper to get display value for sex
  const getSexDisplay = (value: string): string => {
    return capitalize(value)
  }

  // Get payment frequency display
  const getPaymentFrequencyDisplay = (frequencies: string[] | undefined): string => {
    if (!frequencies || frequencies.length === 0) return "N/A"
    return frequencies.map(f => 
      f.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
    ).join(', ')
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl! max-h-[95vh] flex flex-col overflow-hidden p-0 sm:p-0">
        {/* Header */}
        <div className="shrink-0 border-b px-4 pt-6 pb-2 sm:px-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-xl font-semibold tracking-tight sm:text-2xl">
              <Pencil className="h-5 w-5 text-amber-600" />
              Edit Client
            </DialogTitle>
            <DialogDescription className="mt-1 sm:mt-1.5">
              Update the client's personal information, package, and beneficiaries.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Tabs */}
        <div className="shrink-0 border-b px-4 pt-2 sm:px-6">
          <div className="flex gap-1">
            {[
              { id: 'client', label: 'Personal Info', icon: Users },
              { id: 'package', label: 'Package', icon: Package },
              { id: 'beneficiaries', label: 'Beneficiaries', icon: Heart },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Client Information Tab */}
            {activeTab === 'client' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="f_name" className="text-xs">First Name *</Label>
                    <Input
                      id="f_name"
                      name="f_name"
                      value={formData.f_name}
                      onChange={handleInputChange}
                      className={`h-10 ${errors.f_name ? 'border-red-500' : ''}`}
                    />
                    {errors.f_name && <p className="text-xs text-red-500">{errors.f_name}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="l_name" className="text-xs">Last Name *</Label>
                    <Input
                      id="l_name"
                      name="l_name"
                      value={formData.l_name}
                      onChange={handleInputChange}
                      className={`h-10 ${errors.l_name ? 'border-red-500' : ''}`}
                    />
                    {errors.l_name && <p className="text-xs text-red-500">{errors.l_name}</p>}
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
                        <SelectValue>
                          {formData.sex ? getSexDisplay(formData.sex) : "Select sex"}
                        </SelectValue>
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
                      className={`h-10 ${errors.dob ? 'border-red-500' : ''}`}
                    />
                    {errors.dob && <p className="text-xs text-red-500">{errors.dob}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="civil_status" className="text-xs">Civil Status *</Label>
                    <Select
                      value={formData.civil_status}
                      onValueChange={(value) => handleSelectChange("civil_status", value || "")}
                    >
                      <SelectTrigger className="h-10 w-full">
                        <SelectValue>
                          {formData.civil_status ? getCivilStatusDisplay(formData.civil_status) : "Select civil status"}
                        </SelectValue>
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
                      className={`h-10 ${errors.address ? 'border-red-500' : ''}`}
                    />
                    {errors.address && <p className="text-xs text-red-500">{errors.address}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contact_number" className="text-xs">Contact Number *</Label>
                    <Input
                      id="contact_number"
                      name="contact_number"
                      type="tel"
                      value={formData.contact_number}
                      onChange={handleInputChange}
                      placeholder="09123456789"
                      className={`h-10 ${errors.contact_number ? 'border-red-500' : ''}`}
                    />
                    {errors.contact_number && <p className="text-xs text-red-500">{errors.contact_number}</p>}
                    <p className="text-[10px] text-muted-foreground">Enter numbers only (e.g., 09123456789)</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="status" className="text-xs">Status *</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value) => handleSelectChange("status", value || "")}
                    >
                      <SelectTrigger className="h-10 w-full">
                        <SelectValue>
                          {formData.status ? getStatusDisplay(formData.status) : "Select status"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}

            {/* Package Tab */}
            {activeTab === 'package' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="service_package_id" className="text-xs">Service Package *</Label>
                    <Select
                      value={formData.package.service_package_id ? String(formData.package.service_package_id) : ""}
                      onValueChange={(value) => handlePackageChange("service_package_id", parseInt(value || ""))}
                    >
                      <SelectTrigger className={`h-10 w-full ${errors.service_package ? 'border-red-500' : ''}`}>
                        <SelectValue>
                          {selectedPackage ? selectedPackage.name : "Select package"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {loadingPackages ? (
                          <SelectItem value="loading" disabled>Loading...</SelectItem>
                        ) : (
                          servicePackages.map((pkg) => (
                            <SelectItem key={pkg.id} value={String(pkg.id)}>
                              <span className="truncate">{pkg.name}</span>
                              <span className="ml-2 text-xs text-muted-foreground">
                                ₱{pkg.price.toLocaleString()}
                              </span>
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    {errors.service_package && <p className="text-xs text-red-500">{errors.service_package}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="quantity" className="text-xs">Quantity *</Label>
                    <Input
                      id="quantity"
                      name="quantity"
                      type="number"
                      min="1"
                      value={formData.package.quantity}
                      onChange={(e) => handlePackageChange("quantity", parseInt(e.target.value, 10) || 1)}
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="mode_of_payment" className="text-xs">Mode of Payment *</Label>
                    <Select
                      value={formData.package.mode_of_payment}
                      onValueChange={(value) => handlePackageChange("mode_of_payment", value || "")}
                    >
                      <SelectTrigger className="h-10 w-full">
                        <SelectValue>
                          {formData.package.mode_of_payment ? getPaymentModeDisplay(formData.package.mode_of_payment) : "Select payment mode"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="annually">Annually</SelectItem>
                        <SelectItem value="one_time_payment">One Time Payment</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="installment_term" className="text-xs">Installment Term</Label>
                    <Input
                      id="installment_term"
                      name="installment_term"
                      type="number"
                      min="1"
                      value={formData.package.installment_term || ""}
                      onChange={(e) => handlePackageChange("installment_term", e.target.value ? parseInt(e.target.value, 10) : null)}
                      placeholder="Number of installments"
                      className="h-10"
                    />
                    <p className="text-[10px] text-muted-foreground">Optional - Leave empty for no installments</p>
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="payment_start_date" className="text-xs">Payment Start Date *</Label>
                    <Input
                      id="payment_start_date"
                      name="payment_start_date"
                      type="date"
                      value={formData.package.payment_start_date}
                      onChange={(e) => handlePackageChange("payment_start_date", e.target.value)}
                      className={`h-10 ${errors.payment_start_date ? 'border-red-500' : ''}`}
                    />
                    {errors.payment_start_date && <p className="text-xs text-red-500">{errors.payment_start_date}</p>}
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
                        <p className="font-medium">₱{selectedPackage.price.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Base Price</p>
                        <p className="font-medium">₱{selectedPackage.base_price.toLocaleString()}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-xs text-muted-foreground">Available Payment Frequencies</p>
                        <p className="font-medium">
                          {getPaymentFrequencyDisplay(selectedPackage.available_payment_frequencies)}
                        </p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-xs text-muted-foreground">Status</p>
                        <Badge variant={selectedPackage.status === 'active' ? 'default' : 'secondary'}>
                          {selectedPackage.status}
                        </Badge>
                      </div>
                    </div>
                    {selectedPackage.inclusions && selectedPackage.inclusions.length > 0 && (
                      <div className="mt-2 pt-2 border-t">
                        <p className="text-xs text-muted-foreground mb-1">Inclusions</p>
                        <div className="flex flex-wrap gap-1">
                          {selectedPackage.inclusions.slice(0, 5).map((inc) => (
                            <Badge key={inc.id} variant="secondary" className="text-xs">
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

            {/* Beneficiaries Tab */}
            {activeTab === 'beneficiaries' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Heart className="h-4 w-4" />
                    Beneficiaries *
                    <Badge variant="secondary" className="text-xs">
                      {formData.beneficiaries.length}
                    </Badge>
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
                            className={`h-9 ${errors[`beneficiary_${index}`] ? 'border-red-500' : ''}`}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Birthdate *</Label>
                          <Input
                            type="date"
                            value={beneficiary.beneficiary_birthdate}
                            onChange={(e) => handleBeneficiaryChange(index, "beneficiary_birthdate", e.target.value)}
                            className={`h-9 ${errors[`beneficiary_${index}`] ? 'border-red-500' : ''}`}
                          />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label className="text-xs">Relationship *</Label>
                          <Input
                            value={beneficiary.beneficiary_relationship}
                            onChange={(e) => handleBeneficiaryChange(index, "beneficiary_relationship", e.target.value)}
                            placeholder="e.g., Spouse, Child, Parent"
                            className={`h-9 ${errors[`beneficiary_${index}`] ? 'border-red-500' : ''}`}
                          />
                        </div>
                      </div>
                      {errors[`beneficiary_${index}`] && (
                        <p className="text-xs text-red-500 mt-2">{errors[`beneficiary_${index}`]}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="flex flex-col-reverse gap-3 pt-4 border-t sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={onClose} className="w-full sm:w-auto">
                Cancel
              </Button>
              <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Save Changes
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default EditClientModal