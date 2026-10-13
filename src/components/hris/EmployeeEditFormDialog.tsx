import { useCallback, useEffect, useState } from "react"
import type { EditEmployeeRequest, Employee } from "@/types/hris.type.ts"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Calendar } from "@/components/ui/calendar.tsx"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover.tsx"
import { Button } from "../ui/button"
import { CalendarIcon, UserCog } from "lucide-react"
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
import { editEmployee, fetchEmployee } from "@/services/hris.service.ts"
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

const sex_options: string[] = ["male", "female"]
const civil_status_options: string[] = [
  "single",
  "married",
  "widowed",
  "separated",
]
const emp_status_options: string[] = ["active", "terminated", "resigned"]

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
  const revalidator = useRevalidator()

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

        const mapped: EditEmployeeRequest = {
          email: employee.user?.email ?? "",
          f_name: employee.f_name,
          l_name: employee.l_name,
          m_name: employee.m_name,
          sex: employee.sex,
          dob: employee.dob,
          employment_status: employee.employment_status,
          civil_status: employee.civil_status,
          contact_number: employee.contact_number,
          address: employee.address,
        }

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

  const hasChanged = useCallback(
    (
      currentData: EditEmployeeRequest | null,
      previousData: EditEmployeeRequest | null
    ): boolean => {
      if (!currentData || !previousData) return false

      return (
        Object.keys(currentData) as Array<keyof EditEmployeeRequest>
      ).some((key) => currentData[key] !== previousData[key])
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

    try {
      const response = await editEmployee(employeeId, data)

      toast.success(response?.message)

      const apiData: EditEmployeeRequest = {
        email: response.data?.user.email,
        f_name: response.data?.f_name,
        l_name: response.data?.l_name,
        m_name: response.data?.m_name,
        sex: response.data?.sex,
        dob: response.data?.dob,
        civil_status: response.data?.civil_status,
        employment_status: response.data?.employment_status,
        contact_number: response.data?.contact_number,
        address: response.data?.address,
      }

      setOldData(apiData)
      setData(apiData)

      setErrors(null)
      setDate(parse(response.data?.dob, "yyyy-MM-dd", new Date()))
      setOpen(false)
      revalidator.revalidate()
    } catch (error) {
      const axiosError = error as AxiosError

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

  const isBusy = loading || loadingEmployee

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <UserCog className="h-5 w-5 text-muted-foreground" />
            Edit Employee
          </DialogTitle>
          <DialogDescription>
            Update the personal information and employment status for this
            employee.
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
            <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
              {/* Personal Information */}
              <section className="space-y-4">
                <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Personal Information
                </h3>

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
                        <p className="text-sm text-red-400">
                          {errors.f_name[0]}
                        </p>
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
                        <p className="text-sm text-red-400">
                          {errors.m_name[0]}
                        </p>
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
                        <p className="text-sm text-red-400">
                          {errors.l_name[0]}
                        </p>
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
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="sex">Sex</Label>
                      {errors?.sex && (
                        <p className="text-sm text-red-400">{errors.sex[0]}</p>
                      )}
                    </div>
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
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="civil-status">Civil Status</Label>
                      {errors?.civil_status && (
                        <p className="text-sm text-red-400">
                          {errors.civil_status[0]}
                        </p>
                      )}
                    </div>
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
                      <p className="text-sm text-red-400">
                        {errors.address[0]}
                      </p>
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

              {/* Employment */}
              <section className="space-y-4 rounded-xl border bg-muted/30 p-5">
                <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Employment
                </h3>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="employment-status">Employment Status</Label>
                    {errors?.employment_status && (
                      <p className="text-sm text-red-400">
                        {errors.employment_status[0]}
                      </p>
                    )}
                  </div>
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
                        {emp_status_options.map((option) => (
                          <SelectItem key={option} value={option}>
                            <span className="capitalize">{option}</span>
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              </section>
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
