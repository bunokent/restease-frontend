import { useCallback, useEffect, useMemo, useState } from "react"
import type {
  CreateEmployeeRequest,
  Role,
  Permission,
  EducationalBackgroundInput,
  CertificateInput,
  LicenseInput,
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
import { CalendarIcon, Plus, ShieldCheck, Trash2 } from "lucide-react"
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
const highest_attainment_options = [
  "None",
  "Elementary",
  "High School",
  "Senior High School",
  "Vocational",
  "College",
  "Post Graduate",
]
const license_status_options = ["Active", "Expired", "Renewed"]

const ALLOWED_MULTI_ROLES = ["painter", "carpenter"]

/**
 * The validation message of a single field, shown right under its input.
 *
 * The slot always reserves its line, so revealing an error never pushes the
 * surrounding fields around and the form keeps its alignment.
 */
const FieldError = ({ message }: { message?: string[] }) => (
  <p className="min-h-[1.125rem] text-xs leading-[1.125rem] break-words text-red-500">
    {message?.[0] ?? ""}
  </p>
)

/**
 * The fields of the form, in the order they appear on screen. The scroll
 * target is picked from this list so the form jumps to the topmost problem
 * instead of whichever field the server happened to mention first.
 */
const FIELD_ORDER = [
  "email",
  "f_name",
  "m_name",
  "l_name",
  "dob",
  "sex",
  "civil_status",
  "contact_number",
  "address",
]

const EDUCATION_FIELDS = [
  "highest_attainment",
  "degree_or_program",
  "field_of_study",
  "institution",
  "start_year",
  "end_year",
  "honors",
]
const CERTIFICATE_FIELDS = [
  "certificate_name",
  "issuing_organization",
  "date_issued",
  "expiry_date",
  "credential_id",
]

const LICENSE_FIELDS = [
  "license_name",
  "issuing_authority",
  "license_number",
  "status",
  "date_issued",
  "expiry_date",
]

/**
 * The position of a field on the form — lower means higher up the page.
 */
const fieldPosition = (key: string): number => {
  const plain = FIELD_ORDER.indexOf(key)

  if (plain !== -1) return plain

  // The educational background is a single, add-on block.
  if (key.startsWith("educational_background.")) {
    const field = key.slice("educational_background.".length)
    const fieldIndex = EDUCATION_FIELDS.indexOf(field)

    return 100 + (fieldIndex === -1 ? 9 : fieldIndex)
  }

  const match = key.match(/^(certificates|licenses)\.(\d+)\.(.+)$/)

  if (match) {
    const [, group, index, field] = match
    const fields = group === "certificates" ? CERTIFICATE_FIELDS : LICENSE_FIELDS
    const fieldIndex = fields.indexOf(field)
    const groupBase = group === "certificates" ? 200 : 300

    return groupBase + Number(index) * 10 + (fieldIndex === -1 ? 9 : fieldIndex)
  }

  // Roles and permissions sit at the very bottom of the form.
  return 1000
}

/**
 * The topmost field that failed validation, if any.
 */
const firstErrorField = (
  errors?: Record<string, string[]> | null
): string | null => {
  if (!errors) return null

  const keys = Object.keys(errors)

  if (keys.length === 0) return null

  return keys.reduce((top, key) =>
    fieldPosition(key) < fieldPosition(top) ? key : top
  )
}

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
  certificates: [],
  licenses: [],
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

  // The educational background is only sent once it has been added.
  const education = data.educational_background

  const addEducationalBackground = () => {
    setData((prev) => ({
      ...prev,
      educational_background: {
        highest_attainment: "",
        degree_or_program: "",
        field_of_study: "",
        institution: "",
        start_year: "",
        end_year: "",
        honors: "",
      },
    }))
  }

  const updateEducationalBackground = (
    field: keyof EducationalBackgroundInput,
    value: EducationalBackgroundInput[keyof EducationalBackgroundInput]
  ) => {
    setData((prev) => ({
      ...prev,
      educational_background: {
        highest_attainment: "",
        ...prev.educational_background,
        [field]: value,
      },
    }))
  }

  const removeEducationalBackground = () => {
    setData((prev) => ({
      ...prev,
      educational_background: undefined,
    }))
  }

  const addCertificate = () => {
    setData((prev) => ({
      ...prev,
      certificates: [
        ...(prev.certificates ?? []),
        {
          certificate_name: "",
          issuing_organization: "",
          date_issued: "",
          expiry_date: "",
          credential_id: "",
        },
      ],
    }))
  }

  const updateCertificate = (
    index: number,
    field: keyof CertificateInput,
    value: CertificateInput[keyof CertificateInput]
  ) => {
    setData((prev) => {
      const list = [...(prev.certificates ?? [])]
      list[index] = { ...list[index], [field]: value }
      return { ...prev, certificates: list }
    })
  }

  const removeCertificate = (index: number) => {
    setData((prev) => ({
      ...prev,
      certificates: (prev.certificates ?? []).filter((_, i) => i !== index),
    }))
  }

  const addLicense = () => {
    setData((prev) => ({
      ...prev,
      licenses: [
        ...(prev.licenses ?? []),
        {
          license_name: "",
          issuing_authority: "",
          license_number: "",
          date_issued: "",
          expiry_date: "",
          status: "Active",
        },
      ],
    }))
  }

  const updateLicense = (
    index: number,
    field: keyof LicenseInput,
    value: LicenseInput[keyof LicenseInput]
  ) => {
    setData((prev) => {
      const list = [...(prev.licenses ?? [])]
      list[index] = { ...list[index], [field]: value }
      return { ...prev, licenses: list }
    })
  }

  const removeLicense = (index: number) => {
    setData((prev) => ({
      ...prev,
      licenses: (prev.licenses ?? []).filter((_, i) => i !== index),
    }))
  }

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
    setErrors(null)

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
        const validationErrors = axiosError.response?.data.errors
        setErrors(validationErrors)
        // Bring the first offending field into view so the user does not have
        // to hunt for what failed.
        requestAnimationFrame(() => {
          const firstErrorKey = firstErrorField(validationErrors)

          if (!firstErrorKey) return

          const field = document.querySelector<HTMLElement>(
            `[data-field="${firstErrorKey}"]`
          )

          if (!field) return

          field.scrollIntoView({ behavior: "smooth", block: "center" })

          const control = field.querySelector<HTMLElement>(
            "input, select, textarea, button"
          )

          control?.focus({ preventScroll: true })
        })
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

              <div className="space-y-2" data-field="email">
                <Label htmlFor="email">Email</Label>
                <Input
                  name="email"
                  id="email"
                  placeholder="E.g. john@example.com"
                  value={data.email}
                  onChange={handleChange}
                  aria-invalid={!!errors?.email}
                />
                <FieldError message={errors?.email} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-2" data-field="f_name">
                  <Label htmlFor="f_name">First Name</Label>
                  <Input
                    name="f_name"
                    id="f_name"
                    placeholder="E.g. john"
                    value={data.f_name}
                    onChange={handleChange}
                    aria-invalid={!!errors?.f_name}
                  />
                  <FieldError message={errors?.f_name} />
                </div>
                <div className="space-y-2" data-field="m_name">
                  <Label htmlFor="m_name">Middle Name (Optional)</Label>
                  <Input
                    name="m_name"
                    id="m_name"
                    placeholder="E.g. dela"
                    value={data.m_name}
                    onChange={handleChange}
                    aria-invalid={!!errors?.m_name}
                  />
                  <FieldError message={errors?.m_name} />
                </div>
                <div className="space-y-2" data-field="l_name">
                  <Label htmlFor="l_name">Last Name</Label>
                  <Input
                    name="l_name"
                    id="l_name"
                    placeholder="E.g. cruz"
                    value={data.l_name}
                    onChange={handleChange}
                    aria-invalid={!!errors?.l_name}
                  />
                  <FieldError message={errors?.l_name} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2" data-field="dob">
                  <Label htmlFor="dob">Date of Birth</Label>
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
                  <FieldError message={errors?.dob} />
                </div>

                <div className="space-y-2" data-field="sex">
                  <Label htmlFor="sex">Sex</Label>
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
                  <FieldError message={errors?.sex} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2" data-field="civil_status">
                  <Label htmlFor="civil_status">Civil Status</Label>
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
                  <FieldError message={errors?.civil_status} />
                </div>

                <div className="space-y-2" data-field="contact_number">
                  <Label htmlFor="contact_number">Contact Number</Label>
                  <Input
                    name="contact_number"
                    id="contact_number"
                    placeholder="09123456789"
                    value={data.contact_number}
                    onChange={handleChange}
                    aria-invalid={!!errors?.contact_number}
                  />
                  <FieldError message={errors?.contact_number} />
                </div>
              </div>

              <div className="space-y-2" data-field="address">
                <Label htmlFor="address">Address</Label>
                <Input
                  name="address"
                  id="address"
                  placeholder="Poblacion, Dalaguete, Cebu"
                  value={data.address}
                  onChange={handleChange}
                  aria-invalid={!!errors?.address}
                />
                <FieldError message={errors?.address} />
              </div>
            </section>

            {/* Educational Background */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                    Educational Background
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Optional — an employee has at most one educational background.
                  </p>
                </div>
                {!education && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addEducationalBackground}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    Add Education
                  </Button>
                )}
              </div>

              {!education ? (
                <p className="text-sm text-muted-foreground">
                  No educational background added.
                </p>
              ) : (
                <div className="space-y-4 rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">Educational Background</p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={removeEducationalBackground}
                      aria-label="Remove educational background"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div
                      className="space-y-2"
                      data-field="educational_background.highest_attainment"
                    >
                      <Label>Highest Attainment</Label>
                      <Select
                        value={education.highest_attainment}
                        onValueChange={(v) =>
                          updateEducationalBackground(
                            "highest_attainment",
                            v ?? ""
                          )
                        }
                      >
                        <SelectTrigger
                          id="educational_background-highest_attainment"
                          className="w-full"
                          aria-invalid={!!errors?.["educational_background.highest_attainment"]}
                        >
                          <SelectValue placeholder="Select attainment" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {highest_attainment_options.map((option) => (
                              <SelectItem key={option} value={option}>
                                {option}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                      <FieldError
                        message={errors?.["educational_background.highest_attainment"]}
                      />
                    </div>
                    <div
                      className="space-y-2"
                      data-field="educational_background.degree_or_program"
                    >
                      <Label>Degree/Program</Label>
                      <Input
                        value={education.degree_or_program ?? ""}
                        onChange={(e) =>
                          updateEducationalBackground(
                            "degree_or_program",
                            e.target.value
                          )
                        }
                        placeholder="e.g. Bachelor of Science"
                        aria-invalid={!!errors?.["educational_background.degree_or_program"]}
                      />
                      <FieldError
                        message={errors?.["educational_background.degree_or_program"]}
                      />
                    </div>
                    <div
                      className="space-y-2"
                      data-field="educational_background.field_of_study"
                    >
                      <Label>Field of Study</Label>
                      <Input
                        value={education.field_of_study ?? ""}
                        onChange={(e) =>
                          updateEducationalBackground(
                            "field_of_study",
                            e.target.value
                          )
                        }
                        placeholder="e.g. Business Administration"
                        aria-invalid={!!errors?.["educational_background.field_of_study"]}
                      />
                      <FieldError
                        message={errors?.["educational_background.field_of_study"]}
                      />
                    </div>
                    <div
                      className="space-y-2"
                      data-field="educational_background.institution"
                    >
                      <Label>Institution</Label>
                      <Input
                        value={education.institution ?? ""}
                        onChange={(e) =>
                          updateEducationalBackground(
                            "institution",
                            e.target.value
                          )
                        }
                        placeholder="School/University"
                        aria-invalid={!!errors?.["educational_background.institution"]}
                      />
                      <FieldError
                        message={errors?.["educational_background.institution"]}
                      />
                    </div>
                    <div
                      className="space-y-2"
                      data-field="educational_background.start_year"
                    >
                      <Label>Start Year</Label>
                      <Input
                        type="number"
                        value={education.start_year ?? ""}
                        onChange={(e) =>
                          updateEducationalBackground("start_year", e.target.value)
                        }
                        placeholder="e.g. 2018"
                        aria-invalid={!!errors?.["educational_background.start_year"]}
                      />
                      <FieldError
                        message={errors?.["educational_background.start_year"]}
                      />
                    </div>
                    <div
                      className="space-y-2"
                      data-field="educational_background.end_year"
                    >
                      <Label>End Year</Label>
                      <Input
                        type="number"
                        value={education.end_year ?? ""}
                        onChange={(e) =>
                          updateEducationalBackground("end_year", e.target.value)
                        }
                        placeholder="e.g. 2022"
                        aria-invalid={!!errors?.["educational_background.end_year"]}
                      />
                      <FieldError
                        message={errors?.["educational_background.end_year"]}
                      />
                    </div>
                    <div
                      className="space-y-2 sm:col-span-2"
                      data-field="educational_background.honors"
                    >
                      <Label>Honors</Label>
                      <Input
                        value={education.honors ?? ""}
                        onChange={(e) =>
                          updateEducationalBackground("honors", e.target.value)
                        }
                        placeholder="e.g. Cum Laude"
                        aria-invalid={!!errors?.["educational_background.honors"]}
                      />
                      <FieldError
                        message={errors?.["educational_background.honors"]}
                      />
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Certificates */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                    Certificates
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Optional — add a row for each certificate.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addCertificate}
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Add Certificate
                </Button>
              </div>
              {(data.certificates ?? []).length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No certificates added.
                </p>
              )}
              {(data.certificates ?? []).map((cert, index) => (
                <div key={index} className="space-y-4 rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">
                      Certificate #{index + 1}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeCertificate(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div
                      className="space-y-2"
                      data-field={`certificates.${index}.certificate_name`}
                    >
                      <Label>Certificate Name</Label>
                      <Input
                        value={cert.certificate_name}
                        onChange={(e) =>
                          updateCertificate(
                            index,
                            "certificate_name",
                            e.target.value
                          )
                        }
                        placeholder="e.g. Carpentry NC II"
                        aria-invalid={!!errors?.[`certificates.${index}.certificate_name`]}
                      />
                      <FieldError
                        message={errors?.[`certificates.${index}.certificate_name`]}
                      />
                    </div>
                    <div
                      className="space-y-2"
                      data-field={`certificates.${index}.issuing_organization`}
                    >
                      <Label>Issuing Organization</Label>
                      <Input
                        value={cert.issuing_organization}
                        onChange={(e) =>
                          updateCertificate(
                            index,
                            "issuing_organization",
                            e.target.value
                          )
                        }
                        placeholder="e.g. TESDA"
                        aria-invalid={!!errors?.[`certificates.${index}.issuing_organization`]}
                      />
                      <FieldError
                        message={errors?.[`certificates.${index}.issuing_organization`]}
                      />
                    </div>
                    <div
                      className="space-y-2"
                      data-field={`certificates.${index}.date_issued`}
                    >
                      <Label>Date Issued</Label>
                      <Input
                        type="date"
                        value={cert.date_issued ?? ""}
                        onChange={(e) =>
                          updateCertificate(
                            index,
                            "date_issued",
                            e.target.value
                          )
                        }
                        aria-invalid={!!errors?.[`certificates.${index}.date_issued`]}
                      />
                      <FieldError
                        message={errors?.[`certificates.${index}.date_issued`]}
                      />
                    </div>
                    <div
                      className="space-y-2"
                      data-field={`certificates.${index}.expiry_date`}
                    >
                      <Label>Expiry Date</Label>
                      <Input
                        type="date"
                        value={cert.expiry_date ?? ""}
                        onChange={(e) =>
                          updateCertificate(
                            index,
                            "expiry_date",
                            e.target.value
                          )
                        }
                        aria-invalid={!!errors?.[`certificates.${index}.expiry_date`]}
                      />
                      <FieldError
                        message={errors?.[`certificates.${index}.expiry_date`]}
                      />
                    </div>
                    <div
                      className="space-y-2 sm:col-span-2"
                      data-field={`certificates.${index}.credential_id`}
                    >
                      <Label>Credential ID</Label>
                      <Input
                        value={cert.credential_id ?? ""}
                        onChange={(e) =>
                          updateCertificate(
                            index,
                            "credential_id",
                            e.target.value
                          )
                        }
                        placeholder="Optional"
                        aria-invalid={!!errors?.[`certificates.${index}.credential_id`]}
                      />
                      <FieldError
                        message={errors?.[`certificates.${index}.credential_id`]}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {/* Licenses */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                    Licenses
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Optional — add a row for each license.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addLicense}
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Add License
                </Button>
              </div>
              {(data.licenses ?? []).length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No licenses added.
                </p>
              )}
              {(data.licenses ?? []).map((license, index) => (
                <div key={index} className="space-y-4 rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">License #{index + 1}</p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeLicense(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div
                      className="space-y-2"
                      data-field={`licenses.${index}.license_name`}
                    >
                      <Label>License Name</Label>
                      <Input
                        value={license.license_name}
                        onChange={(e) =>
                          updateLicense(index, "license_name", e.target.value)
                        }
                        placeholder="e.g. Embalmer License"
                        aria-invalid={!!errors?.[`licenses.${index}.license_name`]}
                      />
                      <FieldError
                        message={errors?.[`licenses.${index}.license_name`]}
                      />
                    </div>
                    <div
                      className="space-y-2"
                      data-field={`licenses.${index}.issuing_authority`}
                    >
                      <Label>Issuing Authority</Label>
                      <Input
                        value={license.issuing_authority}
                        onChange={(e) =>
                          updateLicense(
                            index,
                            "issuing_authority",
                            e.target.value
                          )
                        }
                        placeholder="e.g. PRC, DOH, LGU"
                        aria-invalid={!!errors?.[`licenses.${index}.issuing_authority`]}
                      />
                      <FieldError
                        message={errors?.[`licenses.${index}.issuing_authority`]}
                      />
                    </div>
                    <div
                      className="space-y-2"
                      data-field={`licenses.${index}.license_number`}
                    >
                      <Label>License Number</Label>
                      <Input
                        value={license.license_number}
                        onChange={(e) =>
                          updateLicense(index, "license_number", e.target.value)
                        }
                        placeholder="License number"
                        aria-invalid={!!errors?.[`licenses.${index}.license_number`]}
                      />
                      <FieldError
                        message={errors?.[`licenses.${index}.license_number`]}
                      />
                    </div>
                    <div
                      className="space-y-2"
                      data-field={`licenses.${index}.status`}
                    >
                      <Label>Status</Label>
                      <Select
                        value={license.status ?? "Active"}
                        onValueChange={(v) =>
                          updateLicense(index, "status", v ?? "Active")
                        }
                      >
                        <SelectTrigger
                          id={`licenses-${index}-status`}
                          className="w-full"
                          aria-invalid={!!errors?.[`licenses.${index}.status`]}
                        >
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {license_status_options.map((option) => (
                              <SelectItem key={option} value={option}>
                                {option}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                      <FieldError message={errors?.[`licenses.${index}.status`]} />
                    </div>
                    <div
                      className="space-y-2"
                      data-field={`licenses.${index}.date_issued`}
                    >
                      <Label>Date Issued</Label>
                      <Input
                        type="date"
                        value={license.date_issued ?? ""}
                        onChange={(e) =>
                          updateLicense(index, "date_issued", e.target.value)
                        }
                        aria-invalid={!!errors?.[`licenses.${index}.date_issued`]}
                      />
                      <FieldError
                        message={errors?.[`licenses.${index}.date_issued`]}
                      />
                    </div>
                    <div
                      className="space-y-2"
                      data-field={`licenses.${index}.expiry_date`}
                    >
                      <Label>Expiry Date</Label>
                      <Input
                        type="date"
                        value={license.expiry_date ?? ""}
                        onChange={(e) =>
                          updateLicense(index, "expiry_date", e.target.value)
                        }
                        aria-invalid={!!errors?.[`licenses.${index}.expiry_date`]}
                      />
                      <FieldError
                        message={errors?.[`licenses.${index}.expiry_date`]}
                      />
                    </div>
                  </div>
                </div>
              ))}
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

                <div data-field="roles">
                  {errors?.roles && (
                    <p className="text-sm text-red-400">{errors.roles[0]}</p>
                  )}
                </div>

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

                <div data-field="permissions">
                  {errors?.permissions && (
                    <p className="text-sm text-red-400">
                      {errors.permissions[0]}
                    </p>
                  )}
                </div>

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
