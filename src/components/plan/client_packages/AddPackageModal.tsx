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
import { Loader2, Plus, X, Package, Heart, Calendar } from "lucide-react"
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

const AddPackageModal = ({ open, onOpenChange, clientId, clientName, onSuccess }: AddPackageModalProps) => {
  const [loading, setLoading] = useState(false)
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([])
  const [loadingPackages, setLoadingPackages] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<ServicePackage | null>(null)

  const [formData, setFormData] = useState<AddPackageRequest>({
    service_package_id: 0,
    quantity: 1,
    installment_term: null,
    mode_of_payment: "monthly",
    payment_start_date: "",
    beneficiaries: [{ name: "", beneficiary_birthdate: "", beneficiary_relationship: "" }],
  })

  useEffect(() => {
    if (open) {
      fetchServicePackagesData()
      resetForm()
    }
  }, [open])

  const resetForm = () => {
    setFormData({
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
      if (type === "number") {
        return { ...prev, [name]: value ? Number(value) : null }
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
      
      // Handle mode of payment change
      if (name === "mode_of_payment") {
        const mode = value as AddPackageRequest['mode_of_payment']
        
        if (mode === "one_time_payment") {
          return { ...prev, mode_of_payment: mode, installment_term: null }
        }
        
        return { ...prev, mode_of_payment: mode }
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate package selection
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

    // Validate beneficiaries
    for (const beneficiary of formData.beneficiaries) {
      if (!beneficiary.name || !beneficiary.beneficiary_birthdate || !beneficiary.beneficiary_relationship) {
        toast.error("Please fill in all beneficiary fields")
        return
      }
    }

    try {
      setLoading(true)
      await addPackage(clientId, formData)
      toast.success("Package added successfully")
      if (onSuccess) onSuccess()
      resetForm()
      onOpenChange(false)
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || "Failed to add package"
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl! max-h-[90vh] flex flex-col overflow-hidden p-0 sm:p-0">
        {/* Header */}
        <div className="shrink-0 border-b px-4 pt-6 pb-2 sm:px-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-xl font-semibold tracking-tight sm:text-2xl">
              <Package className="h-5 w-5 text-blue-600" />
              Add New Package
            </DialogTitle>
            <DialogDescription className="mt-1 sm:mt-1.5">
              Enroll a new package for <span className="font-medium text-foreground">{clientName}</span>
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Package Information */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Package className="h-4 w-4" />
                Package Information
              </h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="service_package_id" className="text-xs font-medium">
                    Service Package *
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

                <div className="space-y-2">
                  <Label htmlFor="quantity" className="text-xs font-medium">
                    Quantity *
                  </Label>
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
                  <Label htmlFor="mode_of_payment" className="text-xs font-medium">
                    Mode of Payment *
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
                      Installment Term (Years) *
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
                    Payment Start Date *
                  </Label>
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

            {/* Service Dates (Optional) */}
            <div className="space-y-4 pt-2 border-t">
              <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Service Dates <span className="font-normal text-xs">(Optional)</span>
              </h4>
            </div>

            {/* Beneficiaries */}
            <div className="space-y-4 pt-2 border-t">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Heart className="h-4 w-4" />
                  Beneficiaries *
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
                          placeholder="Enter full name"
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
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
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