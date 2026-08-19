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

  const [formData, setFormData] = useState<CreateClientRequest>({
    f_name: "",
    l_name: "",
    m_name: "",
    sex: "male",
    dob: "",
    address: "",
    contact_number: "",
    civil_status: "single",
    status: "active",
    service_package_id: 0,
    quantity: 1,
    mode_of_payment: "monthly",
    start_date: "",
    end_date: "",
    beneficiaries: [{ name: "", beneficiary_birthdate: "", beneficiary_relationship: "" }],
  })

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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => {
      if (name === "service_package_id") {
        return { ...prev, [name]: value ? parseInt(value) : 0 }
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

    if (!formData.f_name || !formData.l_name || !formData.dob || !formData.address || !formData.contact_number) {
      toast.error("Please fill in all required fields")
      return
    }

    if (formData.service_package_id === 0) {
      toast.error("Please select a service package")
      return
    }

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
      setFormData({
        f_name: "",
        l_name: "",
        m_name: "",
        sex: "male",
        dob: "",
        address: "",
        contact_number: "",
        civil_status: "single",
        status: "active",
        service_package_id: 0,
        quantity: 1,
        mode_of_payment: "monthly",
        start_date: "",
        end_date: "",
        beneficiaries: [{ name: "", beneficiary_birthdate: "", beneficiary_relationship: "" }],
      })
    } catch (error) {
      toast.error("Failed to enroll client")
    } finally {
      setLoading(false)
    }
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
                  <Label htmlFor="status" className="text-xs">Status *</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => handleSelectChange("status", value || "")}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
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
                <div className="space-y-2">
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
                    onValueChange={(value) => handleSelectChange("mode_of_payment", value || "monthly")}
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
                  <Label htmlFor="start_date" className="text-xs">Start Date *</Label>
                  <Input
                    id="start_date"
                    name="start_date"
                    type="date"
                    value={formData.start_date}
                    onChange={handleInputChange}
                    className="h-10"
                    required
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="end_date" className="text-xs">End Date</Label>
                  <Input
                    id="end_date"
                    name="end_date"
                    type="date"
                    value={formData.end_date || ""}
                    onChange={handleInputChange}
                    className="h-10"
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