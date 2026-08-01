import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Building2,
  Mail,
  User,
  Phone,
  MapPin,
  Calendar,
  Loader2,
  Shield,
} from "lucide-react"

import type { AxiosError } from "axios"
import {
  createSupplier,
  updateSupplier,
} from "@/services/purchasing.service.ts"
import { toast } from "sonner"
import * as React from "react"
import { useState } from "react"
import type { SupplierRequest, Supplier } from "@/types/purchasing.type.ts"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"

interface Props {
  initData: SupplierRequest
  id: string | null
  setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  type: "update" | "create"
}

const statusOptions = ["active", "inactive"]

const SupplierForm = ({ id, initData, setSuppliers, setOpen, type }: Props) => {
  const [data, setData] = useState<SupplierRequest>(initData)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [selectedStatus, setSelectedStatus] = useState<string>(
    initData?.status ?? ""
  )

  function handleInput(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target

    setData((prev) => ({ ...prev, [name]: value }))
  }

  function handleTextAreaInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const { name, value } = e.target

    setData((prev) => ({ ...prev, [name]: value }))
  }

  function hasChanged(
    currentData: SupplierRequest,
    oldData: SupplierRequest
  ): boolean {
    return (Object.keys(currentData) as Array<keyof SupplierRequest>).some(
      (key) => currentData[key] !== oldData[key]
    )
  }

  function handleStatus(value: string | null) {
    if (value) {
      setSelectedStatus(value)
      setData((prev) => ({ ...prev, status: value }))
    }
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    setLoading(true)
    e.preventDefault()
    try {
      if (type === "create") {
        const response = await createSupplier(data)

        if (response) {
          setErrors(null)
          setSuppliers((prev) =>
            [...prev, response.data].sort((a, b) =>
              a.name.localeCompare(b.name)
            )
          )
          setData(initData)
          toast.success(response?.message)
        }
      } else {
        const response = await updateSupplier(id, data)

        if (response) {
          setErrors(null)
          setSuppliers((prev) =>
            [...[...prev].filter((s) => s.id !== id), response?.data].sort(
              (a, b) => a.name.localeCompare(b.name)
            )
          )
          toast.success(response?.message)
        }
      }
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.response?.status === 422) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        setErrors(axiosError.response?.data.errors)
      } else {
        setErrors(null)
        setLoading(false)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      className="flex h-full flex-col space-y-5 sm:space-y-6"
      onSubmit={handleSubmit}
    >
      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
        <div className="space-y-1.5 md:col-span-2">
          <Label
            htmlFor="name"
            className="flex items-center gap-2 text-sm font-medium"
          >
            <Building2 className="h-4 w-4 text-muted-foreground" />
            Supplier Name
          </Label>
          <div className="relative">
            <Input
              name="name"
              id="name"
              placeholder="Enter supplier name"
              className={`h-11 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 ${
                errors?.name ? "border-red-500 pr-10" : ""
              }`}
              value={data.name}
              onChange={handleInput}
              aria-invalid={!!errors?.name}
            />
            {errors?.name && (
              <div className="absolute top-1/2 right-3 -translate-y-1/2">
                <span className="text-sm font-medium text-red-500">!</span>
              </div>
            )}
          </div>
          {errors?.name && (
            <p className="mt-1 text-sm text-red-500">{errors.name}</p>
          )}
        </div>

        {/* Email */}
        <div className="space-y-1.5 md:col-span-2">
          <Label
            htmlFor="email"
            className="flex items-center gap-2 text-sm font-medium"
          >
            <Mail className="h-4 w-4 text-muted-foreground" />
            Email
          </Label>
          <div className="relative">
            <Input
              name="email"
              id="email"
              type="email"
              placeholder="supplier@example.com"
              className={`h-11 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 ${
                errors?.email ? "border-red-500 pr-10" : ""
              }`}
              value={data.email}
              onChange={handleInput}
              aria-invalid={!!errors?.email}
            />
            {errors?.email && (
              <div className="absolute top-1/2 right-3 -translate-y-1/2">
                <span className="text-sm font-medium text-red-500">!</span>
              </div>
            )}
          </div>
          {errors?.email && (
            <p className="mt-1 text-sm text-red-500">{errors.email}</p>
          )}
        </div>

        {/* Contact Person */}
        <div className="space-y-1.5">
          <Label
            htmlFor="contact_person"
            className="flex items-center gap-2 text-sm font-medium"
          >
            <User className="h-4 w-4 text-muted-foreground" />
            Contact Person
          </Label>
          <div className="relative">
            <Input
              name="contact_person"
              id="contact_person"
              placeholder="John Doe"
              className={`h-11 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 ${
                errors?.contact_person ? "border-red-500 pr-10" : ""
              }`}
              value={data.contact_person}
              onChange={handleInput}
              aria-invalid={!!errors?.contact_person}
            />
            {errors?.contact_person && (
              <div className="absolute top-1/2 right-3 -translate-y-1/2">
                <span className="text-sm font-medium text-red-500">!</span>
              </div>
            )}
          </div>
          {errors?.contact_person && (
            <p className="mt-1 text-sm text-red-500">{errors.contact_person}</p>
          )}
        </div>

        {/* Contact Number */}
        <div className="space-y-1.5">
          <Label
            htmlFor="contact_number"
            className="flex items-center gap-2 text-sm font-medium"
          >
            <Phone className="h-4 w-4 text-muted-foreground" />
            Contact Number
          </Label>
          <div className="relative">
            <Input
              name="contact_number"
              id="contact_number"
              type="tel"
              placeholder="0912 345 6789"
              className={`h-11 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 ${
                errors?.contact_number ? "border-red-500 pr-10" : ""
              }`}
              value={data.contact_number}
              onChange={handleInput}
              aria-invalid={!!errors?.contact_number}
            />
            {errors?.contact_number && (
              <div className="absolute top-1/2 right-3 -translate-y-1/2">
                <span className="text-sm font-medium text-red-500">!</span>
              </div>
            )}
          </div>
          {errors?.contact_number && (
            <p className="mt-1 text-sm text-red-500">{errors.contact_number}</p>
          )}
        </div>
      </div>

      {/* Address - Full width */}
      <div className="space-y-1.5">
        <Label
          htmlFor="address"
          className="flex items-center gap-2 text-sm font-medium"
        >
          <MapPin className="h-4 w-4 text-muted-foreground" />
          Address
        </Label>
        <div className="relative">
          <Textarea
            name="address"
            id="address"
            placeholder="Enter full address"
            className={`min-h-20 resize-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 ${
              errors?.address ? "border-red-500" : ""
            }`}
            value={data.address}
            onChange={handleTextAreaInput}
            aria-invalid={!!errors?.address}
          />
          {errors?.address && (
            <div className="absolute top-3 right-3">
              <span className="text-sm font-medium text-red-500">!</span>
            </div>
          )}
        </div>
        {errors?.address && (
          <p className="mt-1 text-sm text-red-500">{errors.address}</p>
        )}
      </div>

      {type === "update" && (
        <div>
          <Label htmlFor="status" className="mb-2">
            <Shield className="h-4 w-4 text-muted-foreground" />
            Status
          </Label>
          <Select
            id="status"
            value={selectedStatus}
            onValueChange={handleStatus}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select Status" />
            </SelectTrigger>
            <SelectContent className="w-85">
              <SelectGroup>
                {statusOptions?.map((option, index) => (
                  <SelectItem key={index} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Since Year - Full width */}
      <div className="w-full space-y-1.5">
        <Label
          htmlFor="since"
          className="flex items-center gap-2 text-sm font-medium"
        >
          <Calendar className="h-4 w-4 text-muted-foreground" />
          Since
        </Label>
        <div className="relative">
          <Input
            name="since"
            id="since"
            type="number"
            placeholder="YYYY"
            className={`h-11 w-full transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 ${
              errors?.since ? "border-red-500 pr-10" : ""
            }`}
            min={1900}
            max={new Date().getFullYear()}
            value={data.since}
            onChange={handleInput}
            aria-invalid={!!errors?.since}
          />
          {errors?.since && (
            <div className="absolute top-1/2 right-3 -translate-y-1/2">
              <span className="text-sm font-medium text-red-500">!</span>
            </div>
          )}
        </div>
        {errors?.since && (
          <p className="mt-1 text-sm text-red-500">{errors.since}</p>
        )}
      </div>

      <div className="mt-auto shrink-0 border-t bg-muted/5 px-0 py-4 sm:px-0">
        <div className="flex w-full flex-col-reverse items-center justify-between gap-3 sm:flex-row sm:items-center sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setErrors(null)
              setOpen(false)
            }}
            className="h-11 w-full min-w-25 cursor-pointer transition-all hover:bg-muted sm:w-auto"
            disabled={loading}
          >
            Cancel
          </Button>
          {type === "create" ? (
            <Button
              type="submit"
              className="h-11 w-full min-w-35 cursor-pointer bg-blue-600 shadow-sm transition-all hover:bg-blue-700 hover:shadow-md sm:w-auto"
              disabled={loading}
            >
              <span className="flex items-center justify-center gap-2">
                {loading ? (
                  <>
                    Creating
                    <Loader2 className="animate-spin" />
                  </>
                ) : (
                  <>Create Supplier</>
                )}
              </span>
            </Button>
          ) : (
            <Button
              type="submit"
              className="h-11 w-full min-w-35 cursor-pointer bg-blue-600 shadow-sm transition-all hover:bg-blue-700 hover:shadow-md sm:w-auto"
              disabled={loading || !hasChanged(data, initData)}
            >
              Update Supplier
            </Button>
          )}
        </div>
      </div>
    </form>
  )
}

export default SupplierForm
