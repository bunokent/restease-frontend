// components/plan/EditPackageModal.tsx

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
  Package, 
  Heart, 
  Users, 
  Plus, 
  X,
  Gift,
  Calendar,
  Edit
} from "lucide-react"
import { updateClientPackage, fetchServicePackages } from "@/services/plan.service"
import type { 
  ClientPackage, 
  ServicePackage, 
  ClientPackageDetail,
  UpdateClientPackageRequest 
} from "@/types/plan.type"

interface Props {
  open: boolean
  clientPackage: ClientPackage | null
  onClose: () => void
  onSuccess: () => void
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
    const date = new Date(dateString)
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0]
    }
    return ""
  } catch {
    return ""
  }
}

const EditPackageModal = ({ open, clientPackage, onClose, onSuccess }: Props) => {
  const [loading, setLoading] = useState(false)
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([])
  const [loadingPackages, setLoadingPackages] = useState(false)
  const [activeTab, setActiveTab] = useState<'package' | 'beneficiaries'>('package')
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Get the first detail from the package details array
  const getFirstDetail = (): ClientPackageDetail | null => {
    if (!clientPackage?.details || clientPackage.details.length === 0) return null
    return clientPackage.details[0]
  }

  // Initialize form data - using UpdateClientPackageRequest structure
  const [formData, setFormData] = useState<UpdateClientPackageRequest>({
    service_package_id: 0,
    quantity: 1,
    mode_of_payment: 'monthly',
    payment_start_date: formatDateForInput(new Date().toISOString()),
    installment_term: null,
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

  // Initialize form data from client package
  useEffect(() => {
    if (clientPackage) {
      const detail = getFirstDetail()
      
      // Get beneficiaries from the first detail
      const beneficiaries = detail?.beneficiaries?.map((b: any) => ({
        id: b.id,
        name: b.name || "",
        beneficiary_birthdate: parseDateForInput(b.beneficiary_birthdate),
        beneficiary_relationship: b.beneficiary_relationship || "",
      })) || [{ name: "", beneficiary_birthdate: "", beneficiary_relationship: "" }]

      setFormData({
        service_package_id: clientPackage.service_package?.id || 0,
        quantity: clientPackage.quantity || 1,
        mode_of_payment: (toLower(detail?.mode_of_payment) as 'monthly' | 'annually' | 'quarterly' | 'one_time_payment') || 'monthly',
        payment_start_date: parseDateForInput(detail?.payment_start_date),
        installment_term: detail?.installment_term || null,
        beneficiaries: beneficiaries,
      })
      setErrors({})
    }
  }, [clientPackage])

  const handlePackageChange = (
    name: keyof Omit<UpdateClientPackageRequest, 'beneficiaries'>, 
    value: string | number | null
  ) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: "" }))
    }
  }

  const handleBeneficiaryChange = (
    index: number,
    field: keyof NonNullable<UpdateClientPackageRequest['beneficiaries']>[0],
    value: string
  ) => {
    const updated = [...(formData.beneficiaries || [])]
    updated[index] = { ...updated[index], [field]: value }
    setFormData(prev => ({ ...prev, beneficiaries: updated }))
    // Clear error for this beneficiary
    if (errors[`beneficiary_${index}`]) {
      setErrors(prev => ({ ...prev, [`beneficiary_${index}`]: "" }))
    }
  }

  const addBeneficiary = () => {
    setFormData(prev => ({
      ...prev,
      beneficiaries: [...(prev.beneficiaries || []), { name: "", beneficiary_birthdate: "", beneficiary_relationship: "" }],
    }))
  }

  const removeBeneficiary = (index: number) => {
    if (!formData.beneficiaries || formData.beneficiaries.length <= 1) {
      toast.warning("At least one beneficiary is required")
      return
    }
    setFormData(prev => ({
      ...prev,
      beneficiaries: prev.beneficiaries?.filter((_, i) => i !== index) || [],
    }))
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (formData.service_package_id === 0) {
      newErrors.service_package_id = "Please select a service package"
    }
    if (formData.quantity < 1) {
      newErrors.quantity = "Quantity must be at least 1"
    }
    if (!formData.payment_start_date) {
      newErrors.payment_start_date = "Payment start date is required"
    }

    // Validate beneficiaries
    if (formData.beneficiaries) {
      for (let i = 0; i < formData.beneficiaries.length; i++) {
        const b = formData.beneficiaries[i]
        if (!b.name || !b.beneficiary_birthdate || !b.beneficiary_relationship) {
          newErrors[`beneficiary_${i}`] = "All beneficiary fields are required"
        }
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!clientPackage) return

    if (!validateForm()) {
      const firstError = Object.values(errors)[0]
      if (firstError) toast.error(firstError)
      return
    }

    // Prepare the data - remove empty beneficiaries
    const submitData: UpdateClientPackageRequest = {
      service_package_id: formData.service_package_id,
      quantity: formData.quantity,
      mode_of_payment: formData.mode_of_payment,
      payment_start_date: formData.payment_start_date,
      installment_term: formData.installment_term,
      beneficiaries: formData.beneficiaries?.filter(b => b.name && b.beneficiary_birthdate && b.beneficiary_relationship),
    }

    try {
      setLoading(true)
      await updateClientPackage(clientPackage.id, submitData)
      toast.success("Package updated successfully")
      onSuccess()
      onClose()
    } catch (error: any) {
      console.error("Update error:", error)
      if (error.response?.data?.message) {
        toast.error(error.response.data.message)
      } else if (error.response?.data?.errors) {
        const errors = error.response.data.errors
        const errorMessages = Object.values(errors).flat().join(", ")
        toast.error(`Validation failed: ${errorMessages}`)
      } else {
        toast.error("Failed to update package")
      }
    } finally {
      setLoading(false)
    }
  }

  const selectedPackage = servicePackages.find(p => p.id === formData.service_package_id)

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

  // Get payment frequency display
  const getPaymentFrequencyDisplay = (frequencies: string[] | undefined): string => {
    if (!frequencies || frequencies.length === 0) return "N/A"
    return frequencies.map(f => 
      f.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
    ).join(', ')
  }

  if (!clientPackage) return null

  const packageName = clientPackage.service_package?.name || "Package"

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
              Update package details and beneficiaries for <span className="font-medium">{packageName}</span>
              
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Tabs */}
        <div className="shrink-0 border-b px-4 pt-2 sm:px-6">
          <div className="flex gap-1">
            {[
              { id: 'package', label: 'Package Details', icon: Package },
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
            {/* Package Details Tab */}
            {activeTab === 'package' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="service_package_id" className="text-xs font-medium">
                      Service Package <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.service_package_id ? String(formData.service_package_id) : ""}
                      onValueChange={(value) => handlePackageChange("service_package_id", parseInt(value || "0"))}
                    >
                      <SelectTrigger className={`h-10 w-full ${errors.service_package_id ? 'border-red-500' : ''}`}>
                        <SelectValue placeholder="Select package">
                          {selectedPackage ? selectedPackage.name : "Select package"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {loadingPackages ? (
                          <SelectItem value="loading" disabled>Loading...</SelectItem>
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
                    {errors.service_package_id && <p className="text-xs text-red-500">{errors.service_package_id}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="quantity" className="text-xs font-medium">
                      Quantity <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="quantity"
                      type="number"
                      min="1"
                      value={formData.quantity}
                      onChange={(e) => handlePackageChange("quantity", parseInt(e.target.value, 10) || 1)}
                      className={`h-10 ${errors.quantity ? 'border-red-500' : ''}`}
                    />
                    {errors.quantity && <p className="text-xs text-red-500">{errors.quantity}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="mode_of_payment" className="text-xs font-medium">
                      Mode of Payment <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.mode_of_payment}
                      onValueChange={(value) => handlePackageChange("mode_of_payment", value)}
                    >
                      <SelectTrigger className="h-10 w-full">
                        <SelectValue placeholder="Select payment mode" />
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
                    <Label htmlFor="installment_term" className="text-xs font-medium">
                      Installment Term
                    </Label>
                    <Input
                      id="installment_term"
                      type="number"
                      min="1"
                      value={formData.installment_term || ""}
                      onChange={(e) => handlePackageChange("installment_term", e.target.value ? parseInt(e.target.value, 10) : null)}
                      placeholder="Number of installments"
                      className="h-10"
                    />
                    <p className="text-[10px] text-muted-foreground">Optional - Leave empty for no installments</p>
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="payment_start_date" className="text-xs font-medium">
                      Payment Start Date <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="payment_start_date"
                        type="date"
                        value={formData.payment_start_date}
                        onChange={(e) => handlePackageChange("payment_start_date", e.target.value)}
                        className={`h-10 pl-9 ${errors.payment_start_date ? 'border-red-500' : ''}`}
                      />
                    </div>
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
                    <Users className="h-4 w-4" />
                    Beneficiaries <span className="text-red-500">*</span>
                    <Badge variant="secondary" className="text-xs">
                      {formData.beneficiaries?.length || 0}
                    </Badge>
                  </h4>
                  <Button type="button" variant="outline" size="sm" onClick={addBeneficiary} className="h-8 gap-1">
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>
                <div className="space-y-3">
                  {formData.beneficiaries?.map((beneficiary, index) => (
                    <div key={index} className="relative rounded-lg border p-4">
                      {(formData.beneficiaries?.length || 0) > 1 && (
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
                          <Label className="text-xs font-medium">Name <span className="text-red-500">*</span></Label>
                          <Input
                            value={beneficiary.name}
                            onChange={(e) => handleBeneficiaryChange(index, "name", e.target.value)}
                            placeholder="Enter name"
                            className={`h-9 ${errors[`beneficiary_${index}`] ? 'border-red-500' : ''}`}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">Birthdate <span className="text-red-500">*</span></Label>
                          <div className="relative">
                            <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                            <Input
                              type="date"
                              value={beneficiary.beneficiary_birthdate}
                              onChange={(e) => handleBeneficiaryChange(index, "beneficiary_birthdate", e.target.value)}
                              className={`h-9 pl-8 ${errors[`beneficiary_${index}`] ? 'border-red-500' : ''}`}
                            />
                          </div>
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label className="text-xs font-medium">Relationship <span className="text-red-500">*</span></Label>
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
                <p className="text-xs text-muted-foreground">
                  <span className="text-red-500">*</span> All beneficiary fields are required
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