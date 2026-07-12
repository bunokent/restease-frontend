import { useCallback, useMemo, useState } from "react"
import type {
  CreateEmployeeRequest,
  RolePermission,
  Permission,
} from "@/types/hris.type.ts"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Calendar } from "@/components/ui/calendar.tsx"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover.tsx"
import { Button } from "../ui/button"
import { CalendarIcon } from "lucide-react"
import { format } from "date-fns"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import { Checkbox } from "@/components/ui/checkbox.tsx"
import { cn } from "@/lib/utils.ts"
import * as React from "react"
import type { AxiosError } from "axios"
import { createEmployee } from "@/services/hris.service.ts"
import { Spinner } from "@/components/ui/spinner.tsx"
import { toast } from "sonner"

const sex_options = ["male", "female"]
const civil_status_options = ["single", "married", "widowed", "separated"]

interface Props {
  rolePermissions: RolePermission[]
}

const EmployeeCreateForm = ({ rolePermissions }: Props) => {
  const [data, setData] = useState<CreateEmployeeRequest>({
    email: "",
    f_name: "",
    l_name: "",
    m_name: "",
    sex: "",
    dob: "",
    civil_status: "",
    contact_number: "",
    address: "",
    roles: [],
    permissions: [],
  })

  const [date, setDate] = useState<Date>()
  const [openDate, setOpenDate] = useState<boolean>(false)
  const [errors, setErrors] = useState<Record<string, string[]> | null>()
  const [loading, setLoading] = useState<boolean>(false)

  const getPermissions = useCallback(
    (roleIds: number[]) => {
      if (data.roles.length === 0) return []
      const roles = rolePermissions.filter((role) => roleIds.includes(role.id))
      const perms = roles.flatMap((role) => role.permissions)

      return [...new Map(perms.map((p) => [p.id, p])).values()]
    },
    [rolePermissions, data.roles]
  )
  const permissions = useMemo<Permission[]>(
    () => getPermissions(data.roles),
    [getPermissions, data.roles]
  )

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target

    setData((prev) => ({ ...prev, [name]: value }))
  }

  function handleSex(value: string | null) {
    if (value) setData((prev) => ({ ...prev, sex: value }))
  }

  function handleCivilStatus(value: string | null) {
    if (value) setData((prev) => ({ ...prev, civil_status: value }))
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    setLoading(true)
    e.preventDefault()

    try {
      const response = await createEmployee(data)

      toast.success(response?.message)
      setData({
        email: "",
        f_name: "",
        l_name: "",
        m_name: "",
        sex: "",
        dob: "",
        civil_status: "",
        contact_number: "",
        address: "",
        roles: [],
        permissions: [],
      })

      setErrors(null)
      setDate(undefined)
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.status === 400) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        toast.error(axiosError.response?.data.message ?? "")
      }

      if (axiosError.status === 422) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        setErrors(axiosError.response?.data.errors)
      } else {
        setErrors(null)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="mx-5 mb-5" onSubmit={handleSubmit}>
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Personal Information</h3>

        <div className="space-y-2">
          <div className="flex gap-2">
            <Label htmlFor="email">Email</Label>
            {errors?.email && (
              <p className="text-sm text-red-400">{errors.email[0]}</p>
            )}
          </div>
          <Input
            name="email"
            id="email"
            placeholder="E.g. john@example.com"
            value={data.email}
            onChange={handleChange}
            aria-invalid={!!errors?.email}
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <div className="flex gap-2">
              <Label htmlFor="f_name">First Name</Label>
              {errors?.f_name && (
                <p className="text-sm text-red-400">{errors.f_name[0]}</p>
              )}
            </div>
            <Input
              name="f_name"
              id="f_name"
              placeholder="E.g. john"
              value={data.f_name}
              onChange={(e) => handleChange(e)}
              aria-invalid={!!errors?.f_name}
            />
          </div>
          <div className="space-y-2">
            <div className="flex gap-2">
              <Label htmlFor="m_name">Middle Name</Label>
              {errors?.m_name && (
                <p className="text-sm text-red-400">{errors.m_name[0]}</p>
              )}
            </div>
            <Input
              name="m_name"
              id="m_name"
              placeholder="E.g. dela"
              value={data.m_name}
              onChange={(e) => handleChange(e)}
              aria-invalid={!!errors?.m_name}
            />
          </div>
          <div className="space-y-2">
            <div className="flex gap-2">
              <Label htmlFor="l_name">Last Name</Label>
              {errors?.l_name && (
                <p className="text-sm text-red-400">{errors.l_name[0]}</p>
              )}
            </div>
            <Input
              name="l_name"
              id="l_name"
              placeholder="E.g. cruz"
              value={data.l_name}
              onChange={(e) => handleChange(e)}
              aria-invalid={!!errors?.l_name}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex gap-2">
              <Label htmlFor="dob">Date of Birth</Label>
              {errors?.dob && (
                <p className="text-sm text-red-400">{errors.dob[0]}</p>
              )}
            </div>
            <Popover open={openDate} onOpenChange={() => setOpenDate(true)}>
              <PopoverTrigger
                render={
                  <Button
                    id="dob"
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !date && "text-muted-foreground",
                      errors?.dob && "border-red-400"
                    )}
                    aria-invalid={!!errors?.dob}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? (
                      <span>{format(date, "MMMM d, yyyy")}</span>
                    ) : (
                      <span>Pick a date</span>
                    )}
                  </Button>
                }
              ></PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  captionLayout="dropdown"
                  onSelect={(value) => {
                    setDate(value)
                    setOpenDate(false)
                    setData((prev) => ({
                      ...prev,
                      dob: format(value as Date, "yyyy-MM-dd"),
                    }))
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <div className="flex gap-2">
              <Label htmlFor="sex">Sex</Label>
              {errors?.sex && (
                <p className="text-sm text-red-400">{errors.sex[0]}</p>
              )}
            </div>
            <Select
              id="sex"
              onValueChange={(value: string | null) => handleSex(value)}
              value={data.sex}
            >
              <SelectTrigger className="w-full" aria-invalid={!!errors?.sex}>
                <SelectValue placeholder="Select your sex" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {sex_options.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex gap-2">
              <Label htmlFor="civil_status">Civil Status</Label>
              {errors?.civil_status && (
                <p className="text-sm text-red-400">{errors.civil_status[0]}</p>
              )}
            </div>
            <Select
              id="civil_status"
              value={data.civil_status}
              onValueChange={handleCivilStatus}
            >
              <SelectTrigger className="w-full" aria-invalid={!!errors?.sex}>
                <SelectValue placeholder="Select your status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {civil_status_options.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex gap-2">
              <Label htmlFor="contact_number">Contact Number</Label>
              {errors?.contact_number && (
                <p className="text-sm text-red-400">
                  {errors.contact_number[0]}
                </p>
              )}
            </div>
            <Input
              name="contact_number"
              id="contact_number"
              placeholder="09123456789"
              value={data.contact_number}
              onChange={handleChange}
              className={errors?.contact_number ? "border-red-400" : ""}
              aria-invalid={!!errors?.contact_number}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex gap-2">
            <Label htmlFor="address">Address</Label>
            {errors?.address && (
              <p className="text-sm text-red-400">{errors.address[0]}</p>
            )}
          </div>
          <Input
            name="address"
            id="address"
            placeholder="Poblacion, Dalaguete, Cebu"
            value={data.address}
            onChange={handleChange}
            aria-invalid={!!errors?.address}
          />
        </div>
      </div>

      {/* Roles & Permissions Section */}
      <div className="mt-4 space-y-6 rounded-lg border p-4">
        <div className="space-y-2">
          <Label className="text-base font-semibold">Roles</Label>
          {errors?.roles && (
            <p className="text-sm text-red-400">{errors.roles[0]}</p>
          )}
          <div className="grid grid-cols-2 gap-2">
            {rolePermissions.map((rp) => (
              <div key={rp.id} className="flex items-center gap-2">
                <Checkbox
                  id={rp.name}
                  checked={data.roles.includes(rp.id)}
                  onCheckedChange={(checked) => {
                    if (checked)
                      setData((prev) => ({
                        ...prev,
                        roles: [...prev.roles, rp.id],
                      }))
                    else {
                      const remainingRoles = data.roles.filter(
                        (role) => role !== rp.id
                      )

                      const remainingPermissions = getPermissions(
                        remainingRoles
                      ).flatMap((p) => p.id)

                      setData((prev) => ({
                        ...prev,
                        roles: remainingRoles,
                        permissions:
                          remainingRoles.length === 0
                            ? []
                            : [
                                ...prev.permissions.filter((p) =>
                                  remainingPermissions.includes(p)
                                ),
                              ],
                      }))
                    }
                  }}
                />
                <Label htmlFor={rp.name} className="cursor-pointer capitalize">
                  {rp.name}
                </Label>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2 border-t pt-4">
          <Label className="text-base font-semibold">Permissions</Label>
          {errors?.permissions && (
            <p className="text-sm text-red-400">{errors.permissions[0]}</p>
          )}
          {permissions.length !== 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {permissions.map((p) => (
                <div key={p.id} className="flex items-center gap-2">
                  <Checkbox
                    checked={data.permissions.includes(p.id)}
                    id={p.name}
                    onCheckedChange={(checked) =>
                      checked
                        ? setData((prev) => ({
                            ...prev,
                            permissions: [...data.permissions, p.id],
                          }))
                        : setData((prev) => ({
                            ...prev,
                            permissions: [...data.permissions].filter(
                              (id) => id !== p.id
                            ),
                          }))
                    }
                  />
                  <Label htmlFor={p.name} className="cursor-pointer capitalize">
                    {p.name.replace(/_/g, " ")}
                  </Label>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">
              Select a role first
            </p>
          )}
        </div>
      </div>

      {/* Submit Button */}
      <Button type="submit" className="mt-4 w-full" disabled={loading}>
        {loading ? (
          <div className="flex items-center gap-2">
            {"Creating Employee"}
            <Spinner className="spin-in" />
          </div>
        ) : (
          "Create Employee"
        )}
      </Button>
    </form>
  )
}

export default EmployeeCreateForm
