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
  Pencil, 
  User, 
  Phone, 
  MapPin, 
  Calendar, 
  Users,
  Mail
} from "lucide-react"
import { updateClient } from "@/services/plan.service"
import type { Client } from "@/types/plan.type"

interface Props {
  open: boolean
  client: Client | null
  onClose: () => void
  onSuccess: () => void
}

interface FormData {
  f_name: string
  l_name: string
  m_name: string
  sex: 'male' | 'female'
  dob: string
  address: string
  contact_number: string
  email: string
  civil_status: 'single' | 'married' | 'widowed'
  status: 'active' | 'inactive'
}

// Helper function to format date for input (yyyy-MM-dd)
const formatDateForInput = (dateString: string | null | undefined): string => {
  if (!dateString) return ""
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return ""
    return date.toISOString().split('T')[0]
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
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [formData, setFormData] = useState<FormData>({
    f_name: "",
    l_name: "",
    m_name: "",
    sex: "male",
    dob: "",
    address: "",
    contact_number: "",
    email: "",
    civil_status: "single",
    status: "active",
  })

  // Initialize form data from client
  useEffect(() => {
    if (client) {
      setFormData({
        f_name: client.f_name || "",
        l_name: client.l_name || "",
        m_name: client.m_name || "",
        sex: (toLower(client.sex) as 'male' | 'female') || "male",
        dob: formatDateForInput(client.dob),
        address: client.address || "",
        contact_number: client.contact_number?.replace(/\s/g, '') || "",
        email: client.email || "",
        civil_status: (toLower(client.civil_status) as 'single' | 'married' | 'widowed') || "single",
        status: (toLower(client.status) as 'active' | 'inactive') || "active",
      })
      setErrors({})
    }
  }, [client])

  // Reset form when modal closes
  useEffect(() => {
    if (!open) {
      setErrors({})
      setLoading(false)
    }
  }, [open])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    
    if (name === "contact_number") {
      const digitsOnly = value.replace(/\D/g, '')
      setFormData(prev => ({ ...prev, [name]: digitsOnly }))
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
    }
    // Clear error for this field
    setErrors(prev => ({ ...prev, [name]: "" }))
  }

  const handleSelectChange = (name: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }))
    setErrors(prev => ({ ...prev, [name]: "" }))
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
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address"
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
      email: formData.email?.trim() || null,
      civil_status: formData.civil_status,
      status: formData.status,
    }

    try {
      setLoading(true)
      await updateClient(client.id, submitData)
      toast.success("Client updated successfully")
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
        toast.error("Failed to update client")
      }
    } finally {
      setLoading(false)
    }
  }

  // Helper to get display value
  const getDisplayValue = (value: string): string => {
    return capitalize(value)
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl! max-h-[90vh] flex flex-col overflow-hidden p-0 sm:p-0">
        {/* Header */}
        <div className="shrink-0 border-b px-4 pt-6 pb-4 sm:px-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-xl font-semibold tracking-tight sm:text-2xl">
              <Pencil className="h-5 w-5 text-amber-600" />
              Edit Client
            </DialogTitle>
            <DialogDescription className="mt-1">
              Update the client's personal information and status.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Personal Information Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <User className="h-4 w-4" />
                Personal Information
              </div>
              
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
                    className={`h-10 ${errors.f_name ? 'border-red-500' : ''}`}
                    placeholder="Enter first name"
                  />
                  {errors.f_name && <p className="text-xs text-red-500">{errors.f_name}</p>}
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
                    className={`h-10 ${errors.l_name ? 'border-red-500' : ''}`}
                    placeholder="Enter last name"
                  />
                  {errors.l_name && <p className="text-xs text-red-500">{errors.l_name}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="m_name" className="text-xs font-medium">Middle Name</Label>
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
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="dob"
                      name="dob"
                      type="date"
                      value={formData.dob}
                      onChange={handleInputChange}
                      className={`h-10 pl-9 ${errors.dob ? 'border-red-500' : ''}`}
                    />
                  </div>
                  {errors.dob && <p className="text-xs text-red-500">{errors.dob}</p>}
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
              </div>
            </div>

            {/* Contact Information Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Phone className="h-4 w-4" />
                Contact Information
              </div>
              
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="address" className="text-xs font-medium">
                    Address <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="address"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      className={`h-10 pl-9 ${errors.address ? 'border-red-500' : ''}`}
                      placeholder="Enter complete address"
                    />
                  </div>
                  {errors.address && <p className="text-xs text-red-500">{errors.address}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contact_number" className="text-xs font-medium">
                    Contact Number <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="contact_number"
                      name="contact_number"
                      type="tel"
                      value={formData.contact_number}
                      onChange={handleInputChange}
                      placeholder="09123456789"
                      className={`h-10 pl-9 ${errors.contact_number ? 'border-red-500' : ''}`}
                    />
                  </div>
                  {errors.contact_number && <p className="text-xs text-red-500">{errors.contact_number}</p>}
                  <p className="text-[10px] text-muted-foreground">Enter numbers only (e.g., 09123456789)</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-xs font-medium">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email || ""}
                      onChange={handleInputChange}
                      placeholder="client@email.com"
                      className={`h-10 pl-9 ${errors.email ? 'border-red-500' : ''}`}
                    />
                  </div>
                  {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
                </div>
              </div>
            </div>

            {/* Status Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Users className="h-4 w-4" />
                Account Status
              </div>
              
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="status" className="text-xs font-medium">
                    Status <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => handleSelectChange("status", value || "")}
                  >
                    <SelectTrigger className="h-10 w-full">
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

            {/* Form Actions */}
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
                  "Save Changes"
                )}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default EditClientModal