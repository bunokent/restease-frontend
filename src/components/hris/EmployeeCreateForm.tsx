import { useCallback, useMemo, useState } from "react"
import type {
  CreateEmployeeRequest,
  Role,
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
  rolePermissions: Role[]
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
      const perms = roles
        .flatMap((role) => role.permissions)
        .filter((p): p is Permission => p != null)

      return [
        ...new Map(perms.map((p): [number, Permission] => [p.id, p])).values(),
      ]
    },
    [rolePermissions, data.roles]
  )

  const permissions = useMemo<Permission[]>(
    () => getPermissions(data.roles),
    [getPermissions, data.roles]
  )

  // Check if role selection is valid (only Painter and Carpenter can have multiple roles)
  const isRoleSelectionValid = useCallback(() => {
    const selectedRoles = rolePermissions.filter((role) =>
      data.roles.includes(role.id)
    )
    const selectedRoleNames = selectedRoles.map((role) => role.name)
    const allowedMultiRoles = ["Painter", "Carpenter"]

    // If more than 1 role selected
    if (selectedRoles.length > 1) {
      // Check if ALL selected roles are either Painter or Carpenter
      const allAreAllowed = selectedRoleNames.every((name) =>
        allowedMultiRoles.includes(name)
      )
      // Check if at least one is Painter or Carpenter
      const hasAllowed = selectedRoleNames.some((name) =>
        allowedMultiRoles.includes(name)
      )

      // Valid if: has at least one allowed role AND all selected roles are allowed
      return hasAllowed && allAreAllowed
    }

    // Single role is always valid
    return true
  }, [data.roles, rolePermissions])

  // Check if a role checkbox should be disabled
  const isRoleDisabled = useCallback(
    (roleId: number) => {
      const role = rolePermissions.find((r) => r.id === roleId)
      if (!role) return false

      const selectedRoles = rolePermissions.filter((r) =>
        data.roles.includes(r.id)
      )
      const selectedRoleNames = selectedRoles.map((r) => r.name)
      const allowedMultiRoles = ["Painter", "Carpenter"]

      // If no roles selected yet, allow selection
      if (selectedRoles.length === 0) return false

      // If the role is already checked, never disable it (allow unchecking)
      if (data.roles.includes(roleId)) return false

      // If user already has a non-allowed (single) role selected, disable
      // every other role, including Painter/Carpenter
      const hasNonAllowed = selectedRoleNames.some(
        (name) => !allowedMultiRoles.includes(name)
      )
      if (hasNonAllowed) {
        return true
      }

      // If role is Painter or Carpenter, and no non-allowed role is
      // selected, always allow selection (so you can select both
      // Painter and Carpenter together)
      if (allowedMultiRoles.includes(role.name)) return false

      // If currently selected roles are only Painter/Carpenter
      const allSelectedAreAllowed = selectedRoleNames.every((name) =>
        allowedMultiRoles.includes(name)
      )

      // If all selected are Painter/Carpenter, allow selecting other Painter/Carpenter only
      if (allSelectedAreAllowed && selectedRoles.length > 0) {
        // Disable non-allowed roles (only Painter/Carpenter can be added)
        return !allowedMultiRoles.includes(role.name)
      }

      return false
    },
    [data.roles, rolePermissions]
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

    // Validate multi-role restriction before submitting
    if (!isRoleSelectionValid()) {
      toast.error("Only Painter and Carpenter can have multiple roles")
      setLoading(false)
      return
    }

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

      <div className="mt-4 space-y-6 rounded-lg border p-4">
        <div className="space-y-2">
          <Label className="text-base font-semibold">Roles</Label>
          {errors?.roles && (
            <p className="text-sm text-red-400">{errors.roles[0]}</p>
          )}
          <div className="grid grid-cols-2 gap-2">
            {rolePermissions.map((rp) => {
              const isDisabled = isRoleDisabled(rp.id)
              const allowedMultiRoles = ["Painter", "Carpenter"]
              const isAllowedRole = allowedMultiRoles.includes(rp.name)

              return (
                <div key={rp.id} className="flex items-center gap-2">
                  <Checkbox
                    id={rp.name}
                    checked={data.roles.includes(rp.id)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        // If trying to add a role
                        const currentSelected = rolePermissions.filter((r) =>
                          data.roles.includes(r.id)
                        )
                        const currentNames = currentSelected.map((r) => r.name)
                        const hasAllowed = currentNames.some((name) =>
                          allowedMultiRoles.includes(name)
                        )

                        // If current has Painter/Carpenter and trying to add non-allowed
                        if (
                          hasAllowed &&
                          !allowedMultiRoles.includes(rp.name)
                        ) {
                          toast.error(
                            "Only Painter and Carpenter can have multiple roles"
                          )
                          return
                        }

                        // If current has non-allowed role and trying to add another
                        const hasNonAllowed = currentNames.some(
                          (name) => !allowedMultiRoles.includes(name)
                        )
                        if (hasNonAllowed && currentSelected.length > 0) {
                          toast.error(
                            "Only Painter and Carpenter can have multiple roles"
                          )
                          return
                        }

                        setData((prev) => ({
                          ...prev,
                          roles: [...prev.roles, rp.id],
                        }))
                      } else {
                        const remainingRoles = data.roles.filter(
                          (role) => role !== rp.id
                        )

                        const remainingPermissions = getPermissions(
                          remainingRoles
                        ).flatMap((p) => p?.id)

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
                    disabled={loading || isDisabled}
                  />
                  <Label
                    htmlFor={rp.name}
                    className={`cursor-pointer capitalize ${
                      isDisabled ? "cursor-not-allowed opacity-50" : ""
                    }`}
                  >
                    {rp.name}
                    {isAllowedRole && (
                      <span className="ml-1 text-xs text-purple-500">
                        (multi-role)
                      </span>
                    )}
                  </Label>
                </div>
              )
            })}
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
      <Button
        type="submit"
        className="mt-4 w-full"
        disabled={loading || (data.roles.length > 1 && !isRoleSelectionValid())}
      >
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
