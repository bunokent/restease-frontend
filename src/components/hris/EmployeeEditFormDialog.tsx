import { useCallback, useEffect, useRef, useState } from "react"
import type {
  CertificateInput,
  EditEmployeeRequest,
  EducationalBackgroundInput,
  Employee,
  LicenseInput,
  ReferralInput,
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
import { CalendarIcon, Plus, Trash2, UserCog } from "lucide-react"
import { format, parse } from "date-fns"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import { cn } from "@/lib/utils.ts"
import * as React from "react"
import type { AxiosError } from "axios"
import { editEmployee, fetchEmployee, fetchReferralOptions } from "@/services/hris.service.ts"
import EmployeeReferralsField, {
  type ReferralEmployeeOption,
} from "@/components/hris/EmployeeReferralsField.tsx"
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
import {
  FieldError,
  civil_status_options,
  employment_status_options,
  highest_attainment_options,
  license_status_options,
  scrollToFirstError,
  sex_options,
} from "@/components/hris/EmployeeFormFields.tsx"

const emptyEducation = (): EducationalBackgroundInput => ({
  highest_attainment: "",
  degree_or_program: "",
  field_of_study: "",
  institution: "",
  start_year: "",
  end_year: "",
  honors: "",
})

const emptyCertificate = (): CertificateInput => ({
  certificate_name: "",
  issuing_organization: "",
  date_issued: "",
  expiry_date: "",
  credential_id: "",
})

const emptyLicense = (): LicenseInput => ({
  license_name: "",
  issuing_authority: "",
  license_number: "",
  date_issued: "",
  expiry_date: "",
  status: "Active",
})

/**
 * Shape the API record into the form state, keeping the row ids so the update
 * can tell an edited row from a new or removed one.
 */
const toFormData = (employee: Employee): EditEmployeeRequest => ({
  email: employee.user?.email ?? "",
  f_name: employee.f_name,
  l_name: employee.l_name,
  m_name: employee.m_name ?? "",
  sex: employee.sex,
  dob: employee.dob,
  employment_status: employee.employment_status,
  civil_status: employee.civil_status,
  contact_number: employee.contact_number,
  address: employee.address,
  educational_background: employee.educational_background
    ? {
        id: employee.educational_background.id,
        highest_attainment: employee.educational_background.highest_attainment,
        degree_or_program: employee.educational_background.degree_or_program ?? "",
        field_of_study: employee.educational_background.field_of_study ?? "",
        institution: employee.educational_background.institution ?? "",
        start_year: employee.educational_background.start_year ?? "",
        end_year: employee.educational_background.end_year ?? "",
        honors: employee.educational_background.honors ?? "",
      }
    : undefined,
  certificates: (employee.certificates ?? []).map((certificate) => ({
    id: certificate.id,
    certificate_name: certificate.certificate_name,
    issuing_organization: certificate.issuing_organization,
    date_issued: certificate.date_issued ?? "",
    expiry_date: certificate.expiry_date ?? "",
    credential_id: certificate.credential_id ?? "",
  })),
  licenses: (employee.licenses ?? []).map((license) => ({
    id: license.id,
    license_name: license.license_name,
    issuing_authority: license.issuing_authority,
    license_number: license.license_number,
    date_issued: license.date_issued ?? "",
    expiry_date: license.expiry_date ?? "",
    status: license.status ?? "Active",
  })),
  referrals: (employee.referrals ?? []).map((referral) => ({
    id: referral.id,
    type: referral.type,
    referred_employee_id: referral.referred_employee_id ?? "",
    referral_name: referral.referral_name ?? "",
    referral_contact_number: referral.referral_contact_number ?? "",
  })),
})

interface Props {
  employeeId: string
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
}

const EmployeeEditFormDialog = ({ employeeId, open, setOpen }: Props) => {
  const [oldData, setOldData] = useState<EditEmployeeRequest | null>(null)
  const [data, setData] = useState<EditEmployeeRequest | null>(null)

  const [date, setDate] = useState<Date | undefined>()
  const [openDate, setOpenDate] = useState<boolean>(false)
  const [errors, setErrors] = useState<Record<string, string[]> | null>()
  const [loading, setLoading] = useState<boolean>(false)
  const [loadingEmployee, setLoadingEmployee] = useState<boolean>(false)
  const [referralOptions, setReferralOptions] = useState<
    ReferralEmployeeOption[]
  >([])
  const revalidator = useRevalidator()
  const formRef = useRef<HTMLDivElement>(null)

  // Fetch employee data whenever the dialog opens (or the id changes)
  useEffect(() => {
    if (!open || !employeeId) return

    let isMounted = true

    const loadEmployee = async () => {
      try {
        setLoadingEmployee(true)
        setErrors(null)

        const response = await fetchEmployee(employeeId)
        const employee: Employee = response.data
        const mapped = toFormData(employee)

        if (isMounted) {
          setOldData(mapped)
          setData(mapped)
          setDate(parse(employee.dob, "yyyy-MM-dd", new Date()))
        }
      } catch (error) {
        const axiosError = error as AxiosError

        if (isMounted) {
          toast.error("Failed to load employee data")
        }
        console.error(axiosError)
      } finally {
        if (isMounted) {
          setLoadingEmployee(false)
        }
      }
    }

    loadEmployee()

    return () => {
      isMounted = false
    }
  }, [open, employeeId])

  // The internal referral picker can point at any employee, so it uses its own
  // unpaginated endpoint rather than the employee table's paginated search.
  useEffect(() => {
    if (!open) return

    let isMounted = true

    const loadReferralOptions = async () => {
      try {
        const response = await fetchReferralOptions()

        if (isMounted) {
          setReferralOptions(response.data?.employees ?? [])
        }
      } catch (error) {
        const axiosError = error as AxiosError

        if (isMounted) {
          toast.error("Failed to load employees for referrals")
        }
        console.error(axiosError)
      }
    }

    loadReferralOptions()

    return () => {
      isMounted = false
    }
  }, [open])

  const hasChanged = useCallback(
    (
      currentData: EditEmployeeRequest | null,
      previousData: EditEmployeeRequest | null
    ): boolean => {
      if (!currentData || !previousData) return false

      return (Object.keys(currentData) as Array<keyof EditEmployeeRequest>).some(
        (key) => {
          // The qualification sections are objects and arrays, so they are
          // compared by value instead of by reference.
          if (
            key === "educational_background" ||
            key === "certificates" ||
            key === "licenses" ||
            key === "referrals"
          ) {
            return (
              JSON.stringify(currentData[key] ?? null) !==
              JSON.stringify(previousData[key] ?? null)
            )
          }

          return currentData[key] !== previousData[key]
        }
      )
    },
    []
  )

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target

    setData((prev) => (prev ? { ...prev, [name]: value } : prev))
  }

  function handleSex(value: string | null) {
    if (value) setData((prev) => (prev ? { ...prev, sex: value } : prev))
  }

  function handleCivilStatus(value: string | null) {
    if (value)
      setData((prev) => (prev ? { ...prev, civil_status: value } : prev))
  }

  function handleEmploymentStatus(value: string | null) {
    if (value)
      setData((prev) => (prev ? { ...prev, employment_status: value } : prev))
  }

  const addEducationalBackground = () => {
    setData((prev) =>
      prev ? { ...prev, educational_background: emptyEducation() } : prev
    )
  }

  const updateEducationalBackground = (
    field: keyof EducationalBackgroundInput,
    value: EducationalBackgroundInput[keyof EducationalBackgroundInput]
  ) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            educational_background: {
              highest_attainment: "",
              ...prev.educational_background,
              [field]: value,
            },
          }
        : prev
    )
  }

  const removeEducationalBackground = () => {
    // null tells the API to delete the stored row.
    setData((prev) =>
      prev ? { ...prev, educational_background: null } : prev
    )
  }

  const addCertificate = () => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            certificates: [...(prev.certificates ?? []), emptyCertificate()],
          }
        : prev
    )
  }

  const updateCertificate = (
    index: number,
    field: keyof CertificateInput,
    value: CertificateInput[keyof CertificateInput]
  ) => {
    setData((prev) => {
      if (!prev) return prev

      const list = [...(prev.certificates ?? [])]
      list[index] = { ...list[index], [field]: value }

      return { ...prev, certificates: list }
    })
  }

  const removeCertificate = (index: number) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            certificates: (prev.certificates ?? []).filter(
              (_, i) => i !== index
            ),
          }
        : prev
    )
  }

  const addLicense = () => {
    setData((prev) =>
      prev
        ? { ...prev, licenses: [...(prev.licenses ?? []), emptyLicense()] }
        : prev
    )
  }

  const updateLicense = (
    index: number,
    field: keyof LicenseInput,
    value: LicenseInput[keyof LicenseInput]
  ) => {
    setData((prev) => {
      if (!prev) return prev

      const list = [...(prev.licenses ?? [])]
      list[index] = { ...list[index], [field]: value }

      return { ...prev, licenses: list }
    })
  }

  const removeLicense = (index: number) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            licenses: (prev.licenses ?? []).filter((_, i) => i !== index),
          }
        : prev
    )
  }

  const handleReferralsChange = (referrals: ReferralInput[]) => {
    setData((prev) => (prev ? { ...prev, referrals } : prev))
  }

  function handleOpenChange(next: boolean) {
    // Don't allow dismissing the dialog mid-request
    if ((loading || loadingEmployee) && !next) return
    setOpen(next)
    if (!next) {
      setErrors(null)
      setOldData(null)
      setData(null)
      setDate(undefined)
    }
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!data) return

    setLoading(true)
    setErrors(null)

    try {
      const response = await editEmployee(employeeId, data)

      toast.success(response?.message)

      const updated = toFormData(response.data as Employee)

      setOldData(updated)
      setData(updated)
      setErrors(null)
      setDate(parse(response.data?.dob, "yyyy-MM-dd", new Date()))
      setOpen(false)
      revalidator.revalidate()
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.status === 400) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        toast.error(axiosError.response?.data.message ?? "")
        setErrors(null)
      } else if (axiosError.status === 422) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        const validationErrors = axiosError.response?.data.errors
        setErrors(validationErrors)
        // Bring the first offending field into view so the user does not have
        // to hunt for what failed.
        requestAnimationFrame(() =>
          scrollToFirstError(validationErrors, formRef.current)
        )
      } else {
        setErrors(null)
      }
    } finally {
      setLoading(false)
    }
  }

  const isBusy = loading || loadingEmployee
  const education = data?.educational_background

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <UserCog className="h-5 w-5 text-muted-foreground" />
            Edit Employee
          </DialogTitle>
          <DialogDescription>
            Update the personal information, employment status, education,
            certificates and licenses of this employee.
          </DialogDescription>
        </DialogHeader>

        {loadingEmployee ? (
          <div className="flex flex-1 items-center justify-center gap-2 py-20">
            <Spinner className="spin-in" />
            <span className="text-sm text-muted-foreground">
              Loading employee data...
            </span>
          </div>
        ) : !data ? (
          <div className="flex flex-1 items-center justify-center py-20">
            <p className="text-sm text-muted-foreground italic">
              No employee data available
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div
              ref={formRef}
              className="flex-1 space-y-8 overflow-y-auto px-6 py-6"
            >
              {/* Personal Information */}
              <section className="space-y-4">
                <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Personal Information
                </h3>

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
                            if (value) {
                              setDate(value)
                              setData((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      dob: format(value, "yyyy-MM-dd"),
                                    }
                                  : prev
                              )
                            }
                            setOpenDate(false)
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                    <FieldError message={errors?.dob} />
                  </div>

                  <div className="space-y-2" data-field="sex">
                    <Label htmlFor="sex">Sex</Label>
                    <Select
                      name="sex"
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
                    <Label htmlFor="civil-status">Civil Status</Label>
                    <Select
                      name="civil_status"
                      id="civil-status"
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

              {/* Employment */}
              <section className="space-y-4 rounded-xl border bg-muted/30 p-5">
                <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Employment
                </h3>

                <div className="space-y-2" data-field="employment_status">
                  <Label htmlFor="employment-status">Employment Status</Label>
                  <Select
                    name="employment_status"
                    id="employment-status"
                    value={data.employment_status}
                    onValueChange={handleEmploymentStatus}
                  >
                    <SelectTrigger
                      className="w-full"
                      aria-invalid={!!errors?.employment_status}
                    >
                      <SelectValue placeholder="Select employment status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {employment_status_options.map((option) => (
                          <SelectItem key={option} value={option}>
                            <span className="capitalize">{option}</span>
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FieldError message={errors?.employment_status} />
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
                      Optional — an employee has at most one educational
                      background.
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
                      <p className="text-sm font-medium">
                        Educational Background
                      </p>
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
                            aria-invalid={
                              !!errors?.[
                                "educational_background.highest_attainment"
                              ]
                            }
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
                          message={
                            errors?.["educational_background.highest_attainment"]
                          }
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
                          aria-invalid={
                            !!errors?.[
                              "educational_background.degree_or_program"
                            ]
                          }
                        />
                        <FieldError
                          message={
                            errors?.[
                              "educational_background.degree_or_program"
                            ]
                          }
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
                          aria-invalid={
                            !!errors?.["educational_background.field_of_study"]
                          }
                        />
                        <FieldError
                          message={
                            errors?.["educational_background.field_of_study"]
                          }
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
                          aria-invalid={
                            !!errors?.["educational_background.institution"]
                          }
                        />
                        <FieldError
                          message={
                            errors?.["educational_background.institution"]
                          }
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
                            updateEducationalBackground(
                              "start_year",
                              e.target.value
                            )
                          }
                          placeholder="e.g. 2018"
                          aria-invalid={
                            !!errors?.["educational_background.start_year"]
                          }
                        />
                        <FieldError
                          message={
                            errors?.["educational_background.start_year"]
                          }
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
                            updateEducationalBackground(
                              "end_year",
                              e.target.value
                            )
                          }
                          placeholder="e.g. 2022"
                          aria-invalid={
                            !!errors?.["educational_background.end_year"]
                          }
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
                          aria-invalid={
                            !!errors?.["educational_background.honors"]
                          }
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
                  <div
                    key={cert.id ?? `new-certificate-${index}`}
                    className="space-y-4 rounded-lg border p-4"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">
                        Certificate #{index + 1}
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeCertificate(index)}
                        aria-label={`Remove certificate #${index + 1}`}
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
                          aria-invalid={
                            !!errors?.[
                              `certificates.${index}.certificate_name`
                            ]
                          }
                        />
                        <FieldError
                          message={
                            errors?.[`certificates.${index}.certificate_name`]
                          }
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
                          aria-invalid={
                            !!errors?.[
                              `certificates.${index}.issuing_organization`
                            ]
                          }
                        />
                        <FieldError
                          message={
                            errors?.[
                              `certificates.${index}.issuing_organization`
                            ]
                          }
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
                          aria-invalid={
                            !!errors?.[`certificates.${index}.date_issued`]
                          }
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
                          aria-invalid={
                            !!errors?.[`certificates.${index}.expiry_date`]
                          }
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
                          aria-invalid={
                            !!errors?.[`certificates.${index}.credential_id`]
                          }
                        />
                        <FieldError
                          message={
                            errors?.[`certificates.${index}.credential_id`]
                          }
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
                  <div
                    key={license.id ?? `new-license-${index}`}
                    className="space-y-4 rounded-lg border p-4"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">License #{index + 1}</p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeLicense(index)}
                        aria-label={`Remove license #${index + 1}`}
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
                            updateLicense(
                              index,
                              "license_name",
                              e.target.value
                            )
                          }
                          placeholder="e.g. Embalmer License"
                          aria-invalid={
                            !!errors?.[`licenses.${index}.license_name`]
                          }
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
                          aria-invalid={
                            !!errors?.[`licenses.${index}.issuing_authority`]
                          }
                        />
                        <FieldError
                          message={
                            errors?.[`licenses.${index}.issuing_authority`]
                          }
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
                            updateLicense(
                              index,
                              "license_number",
                              e.target.value
                            )
                          }
                          placeholder="License number"
                          aria-invalid={
                            !!errors?.[`licenses.${index}.license_number`]
                          }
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
                            aria-invalid={
                              !!errors?.[`licenses.${index}.status`]
                            }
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
                        <FieldError
                          message={errors?.[`licenses.${index}.status`]}
                        />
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
                          aria-invalid={
                            !!errors?.[`licenses.${index}.date_issued`]
                          }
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
                          aria-invalid={
                            !!errors?.[`licenses.${index}.expiry_date`]
                          }
                        />
                        <FieldError
                          message={errors?.[`licenses.${index}.expiry_date`]}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              {/* Referrals (optional) */}
              <EmployeeReferralsField
                referrals={data?.referrals ?? []}
                employees={referralOptions}
                errors={errors}
                disabled={isBusy}
                onChange={handleReferralsChange}
              />
            </div>

            <DialogFooter className="border-t bg-muted/30 px-6 py-4 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isBusy}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isBusy || !hasChanged(data, oldData)}
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    {"Saving Employee"}
                    <Spinner className="spin-in" />
                  </div>
                ) : (
                  "Save Employee"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default EmployeeEditFormDialog
