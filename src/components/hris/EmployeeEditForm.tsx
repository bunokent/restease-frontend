import { useState } from "react"
import type { EditEmployeeRequest, EmployeeUser } from "@/types/hris.type.ts"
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
import { editEmployee } from "@/services/hris.service.ts"
import { Spinner } from "@/components/ui/spinner.tsx"
import { toast } from "sonner"

const sex_options: string[] = ["male", "female"]
const civil_status_options: string[] = [
  "single",
  "married",
  "widowed",
  "separated",
]
const emp_status_options: string[] = ["active", "terminated", "resigned"]

interface Props {
  id: string
  empData: EmployeeUser
}

const EmployeeEditForm = ({ id, empData }: Props) => {
  const [oldData, setOldData] = useState<EditEmployeeRequest>({
    email: empData.user.email,
    f_name: empData.f_name,
    l_name: empData.l_name,
    m_name: empData.m_name,
    sex: empData.sex,
    dob: empData.dob,
    employment_status: empData.employment_status,
    civil_status: empData.civil_status,
    contact_number: empData.contact_number,
    address: empData.address,
  })

  const [data, setData] = useState<EditEmployeeRequest>(oldData)

  const [date, setDate] = useState<Date>(
    parse(empData.dob, "yyyy-MM-dd", new Date())
  )
  const [openDate, setOpenDate] = useState<boolean>(false)
  const [errors, setErrors] = useState<Record<string, string[]> | null>()
  const [loading, setLoading] = useState<boolean>(false)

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

  function handleEmploymentStatus(value: string | null) {
    if (value) setData((prev) => ({ ...prev, employment_status: value }))
  }

  function hasChanged(
    currentData: EditEmployeeRequest,
    oldData: EditEmployeeRequest
  ): boolean {
    return (Object.keys(currentData) as Array<keyof EditEmployeeRequest>).some(
      (key) => currentData[key] !== oldData[key]
    )
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    setLoading(true)
    e.preventDefault()

    try {
      const response = await editEmployee(id, data)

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
              onChange={handleChange}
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
              onChange={handleChange}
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
              onChange={handleChange}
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
                    if (value) {
                      setDate(value)
                      setData((prev) => ({
                        ...prev,
                        dob: format(value as Date, "yyyy-MM-dd"),
                      }))
                    }
                    setOpenDate(false)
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
              name="sex"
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
              <Label htmlFor="civil-status">Civil Status</Label>
              {errors?.civil_status && (
                <p className="text-sm text-red-400">{errors.civil_status[0]}</p>
              )}
            </div>
            <Select
              name="civil_status"
              id="civil-status"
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

        <div className="space-y-2">
          <div className="flex gap-2">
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
              <SelectValue placeholder="Select your sex" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {emp_status_options.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Submit Button */}
      <Button
        type="submit"
        className="mt-4 w-full"
        disabled={loading || !hasChanged(data, oldData)}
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
    </form>
  )
}

export default EmployeeEditForm
