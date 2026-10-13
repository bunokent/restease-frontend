import { useCallback, useEffect, useMemo, useState } from "react"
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
import { CalendarIcon, ShieldCheck } from "lucide-react"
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
import {
  createEmployee,
  fetchRolePermissions,
} from "@/services/hris.service.ts"
import { Spinner } from "@/components/ui/spinner.tsx"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import { useRevalidator } from "react-router-dom"

const sex_options = ["male", "female"]
const civil_status_options = ["single", "married", "widowed", "separated"]

const ALLOWED_MULTI_ROLES = ["painter", "carpenter"]

const emptyForm: CreateEmployeeRequest = {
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
}

interface Props {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
}

const EmployeeCreateFormDialog = ({ open, setOpen }: Props) => {
  const [rolePermissions, setRolePermissions] = useState<Role[]>([])
  const [loadingRoles, setLoadingRoles] = useState<boolean>(true)

  const [data, setData] = useState<CreateEmployeeRequest>(emptyForm)

  const [date, setDate] = useState<Date>()
  const [openDate, setOpenDate] = useState<boolean>(false)
  const [errors, setErrors] = useState<Record<string, string[]> | null>()
  const [loading, setLoading] = useState<boolean>(false)
  const revalidator = useRevalidator()

  // Fetch role permissions on mount
  useEffect(() => {
    let isMounted = true

    const loadRolePermissions = async () => {
      try {
        setLoadingRoles(true)
        const response = await fetchRolePermissions()

        if (isMounted) {
          setRolePermissions(response.data ?? [])
        }
      } catch (error) {
        const axiosError = error as AxiosError

        if (isMounted) {
          toast.error("Failed to load roles and permissions")
        }
        console.error(axiosError)
      } finally {
        if (isMounted) {
          setLoadingRoles(false)
        }
      }
    }

    loadRolePermissions()

    return () => {
      isMounted = false
    }
  }, [])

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

    if (selectedRoles.length > 1) {
      const allAreAllowed = selectedRoleNames.every((name) =>
        ALLOWED_MULTI_ROLES.includes(name)
      )
      const hasAllowed = selectedRoleNames.some((name) =>
        ALLOWED_MULTI_ROLES.includes(name)
      )

      return hasAllowed && allAreAllowed
    }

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

      if (selectedRoles.length === 0) return false
      if (data.roles.includes(roleId)) return false

      const hasNonAllowed = selectedRoleNames.some(
        (name) => !ALLOWED_MULTI_ROLES.includes(name)
      )
      if (hasNonAllowed) return true

      if (ALLOWED_MULTI_ROLES.includes(role.name)) return false

      const allSelectedAreAllowed = selectedRoleNames.every((name) =>
        ALLOWED_MULTI_ROLES.includes(name)
      )

      if (allSelectedAreAllowed && selectedRoles.length > 0) {
        return !ALLOWED_MULTI_ROLES.includes(role.name)
      }

      return false
    },
    [data.roles, rolePermissions]
  )

  const resetForm = useCallback(() => {
    setData(emptyForm)
    setErrors(null)
    setDate(undefined)
  }, [])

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

  function handleOpenChange(next: boolean) {
    // Don't allow dismissing the dialog mid-request
    if (loading && !next) return
    setOpen(next)
    if (!next) resetForm()
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()

    // Guard: roles must be loaded before submitting
    if (loadingRoles) {
      toast.error("Roles are still loading, please wait")
      return
    }

    setLoading(true)

    if (!isRoleSelectionValid()) {
      toast.error("Only Painter and Carpenter can have multiple roles")
      setLoading(false)
      return
    }

    try {
      const response = await createEmployee(data)

      toast.success(response?.message)
      resetForm()
      setOpen(false)
      revalidator.revalidate()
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
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle className="text-xl">Create Employee</DialogTitle>
          <DialogDescription>
            Fill in the personal details and assign the roles and permissions
            for the new employee.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
            {/* Personal Information */}
            <section className="space-y-4">
              <div className="space-y-0.5">
                <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Personal Information
                </h3>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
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
                    onChange={handleChange}
                    aria-invalid={!!errors?.f_name}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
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
                    onChange={handleChange}
                    aria-invalid={!!errors?.m_name}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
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
                    onChange={handleChange}
                    aria-invalid={!!errors?.l_name}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="dob">Date of Birth</Label>
                    {errors?.dob && (
                      <p className="text-sm text-red-400">{errors.dob[0]}</p>
                    )}
                  </div>
                  <Popover open={openDate} onOpenChange={setOpenDate}>
                    <PopoverTrigger
                      render={
                        <Button
                          type="button"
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
                    />
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        captionLayout="dropdown"
                        selected={date}
                        onSelect={(value) => {
                          if (!value) return
                          setDate(value)
                          setOpenDate(false)
                          setData((prev) => ({
                            ...prev,
                            dob: format(value, "yyyy-MM-dd"),
                          }))
                        }}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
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
                    <SelectTrigger
                      className="w-full"
                      aria-invalid={!!errors?.sex}
                    >
                      <SelectValue placeholder="Select your sex" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {sex_options.map((option) => (
                          <SelectItem key={option} value={option}>
                            <span className="capitalize">{option}</span>
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="civil_status">Civil Status</Label>
                    {errors?.civil_status && (
                      <p className="text-sm text-red-400">
                        {errors.civil_status[0]}
                      </p>
                    )}
                  </div>
                  <Select
                    id="civil_status"
                    value={data.civil_status}
                    onValueChange={handleCivilStatus}
                  >
                    <SelectTrigger
                      className="w-full"
                      aria-invalid={!!errors?.civil_status}
                    >
                      <SelectValue placeholder="Select your status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {civil_status_options.map((option) => (
                          <SelectItem key={option} value={option}>
                            <span className="capitalize">{option}</span>
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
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
                    aria-invalid={!!errors?.contact_number}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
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
            </section>

            {/* Access Control */}
            <section className="space-y-5 rounded-xl border bg-muted/30 p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Access Control
                </h3>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-sm font-medium">Roles</Label>
                  {data.roles.length > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {data.roles.length} selected
                    </span>
                  )}
                </div>

                {errors?.roles && (
                  <p className="text-sm text-red-400">{errors.roles[0]}</p>
                )}

                {loadingRoles ? (
                  <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed py-8">
                    <Spinner className="spin-in" />
                    <span className="text-sm text-muted-foreground">
                      Loading roles...
                    </span>
                  </div>
                ) : rolePermissions.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-6 text-center">
                    <p className="text-sm text-muted-foreground italic">
                      No roles available
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {rolePermissions.map((rp) => {
                      const isDisabled = isRoleDisabled(rp.id)
                      const isChecked = data.roles.includes(rp.id)
                      const isAllowedRole = ALLOWED_MULTI_ROLES.includes(
                        rp.name.toLowerCase()
                      )

                      return (
                        <div
                          key={rp.id}
                          className={cn(
                            "flex items-start gap-3 rounded-lg border bg-background p-3 transition-colors",
                            isChecked && "border-primary/40 bg-primary/5",
                            isDisabled && "opacity-50"
                          )}
                        >
                          <Checkbox
                            id={`role-${rp.id}`}
                            className="mt-0.5"
                            checked={isChecked}
                            disabled={loading || isDisabled}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                const currentSelected = rolePermissions.filter(
                                  (r) => data.roles.includes(r.id)
                                )
                                const currentNames = currentSelected.map(
                                  (r) => r.name
                                )
                                const hasAllowed = currentNames.some((name) =>
                                  ALLOWED_MULTI_ROLES.includes(name)
                                )

                                if (
                                  hasAllowed &&
                                  !ALLOWED_MULTI_ROLES.includes(rp.name)
                                ) {
                                  toast.error(
                                    "Only Painter and Carpenter can have multiple roles"
                                  )
                                  return
                                }

                                const hasNonAllowed = currentNames.some(
                                  (name) => !ALLOWED_MULTI_ROLES.includes(name)
                                )
                                if (
                                  hasNonAllowed &&
                                  currentSelected.length > 0
                                ) {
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
                          />
                          <div className="grid gap-0.5 leading-none">
                            <Label
                              htmlFor={`role-${rp.id}`}
                              className={cn(
                                "text-sm font-medium",
                                isDisabled
                                  ? "cursor-not-allowed"
                                  : "cursor-pointer"
                              )}
                            >
                              {rp.display_name}
                            </Label>
                            {isAllowedRole && (
                              <span className="text-[11px] font-medium text-purple-600">
                                Multi-role allowed
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-3 border-t pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-sm font-medium">Permissions</Label>
                  {permissions.length > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {data.permissions.length} of {permissions.length} selected
                    </span>
                  )}
                </div>

                {errors?.permissions && (
                  <p className="text-sm text-red-400">
                    {errors.permissions[0]}
                  </p>
                )}

                {permissions.length !== 0 ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {permissions.map((p) => {
                      const isChecked = data.permissions.includes(p.id)

                      return (
                        <div
                          key={p.id}
                          className={cn(
                            "flex items-center gap-3 rounded-lg border bg-background p-3 transition-colors",
                            isChecked && "border-primary/40 bg-primary/5"
                          )}
                        >
                          <Checkbox
                            id={`perm-${p.id}`}
                            checked={isChecked}
                            disabled={loading}
                            onCheckedChange={(checked) =>
                              checked
                                ? setData((prev) => ({
                                    ...prev,
                                    permissions: [...prev.permissions, p.id],
                                  }))
                                : setData((prev) => ({
                                    ...prev,
                                    permissions: [...prev.permissions].filter(
                                      (id) => id !== p.id
                                    ),
                                  }))
                            }
                          />
                          <Label
                            htmlFor={`perm-${p.id}`}
                            className="cursor-pointer text-sm"
                          >
                            {p.name}
                          </Label>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed p-6 text-center">
                    <p className="text-sm text-muted-foreground italic">
                      Select a role first to see its permissions
                    </p>
                  </div>
                )}
              </div>
            </section>
          </div>

          <DialogFooter className="border-t bg-muted/30 px-6 py-4 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                loading ||
                loadingRoles ||
                (data.roles.length > 1 && !isRoleSelectionValid())
              }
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
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default EmployeeCreateFormDialog
