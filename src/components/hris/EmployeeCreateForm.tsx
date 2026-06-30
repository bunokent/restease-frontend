import { useMemo, useState } from "react"
import type { CreateEmployee, RolePermission, Permission } from "@/types/hris.type.ts"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import {Calendar} from "@/components/ui/calendar.tsx"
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
import { useLoaderData } from "react-router-dom"
import { Checkbox } from "@/components/ui/checkbox.tsx"
import { cn } from "@/lib/utils.ts"
import * as React from "react"


const sex_options = [
  {
    label: "Male",
    value: "male",
  },
  {
    label: "Female",
    value: "female",
  },
]

const civil_status_options = [
  {
    label: "Single",
    value: "single",
  },
  {
    label: "Married",
    value: "married",
  },
  {
    label: "Widowed",
    value: "widowed",
  },
  {
    label: "Separated",
    value: "separated",
  },
]

const EmployeeCreateForm = () => {
  const [data, setData] = useState<CreateEmployee>({
    email: "",
    f_name: "",
    l_name: "",
    m_name: "",
    sex: null,
    dob: null,
    civil_status: "",
    contact_number: "",
    address: "",
    role: [],
    permissions: [],
  });

  const [date, setDate] = useState<Date>();

  const rolePermissions = useLoaderData<RolePermission[]>();
  const permissions = useMemo<Permission[]>(() => {

    if (data.role.length === 0) {
      return [];
    }

    const roles = rolePermissions.filter(role => data.role.includes(role.id));
    const perms =  roles.flatMap(role => role.permissions)

    return [...new Map(perms.map(perm => [perm.id, perm])).values()]
  }, [data.role, rolePermissions])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const {name, value} = e.target

    setData((prev) => ({...prev, [name]: value}))
  }

  function handleValueChange(value: string | null) {
    setData((prev) => ({...prev, sex: value}))
  }

  return (
    <form className="mx-5 mb-5">
      {/* Name Section */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Personal Information</h3>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            name="email"
            id="email"
            placeholder="E.g. john@example.com"
            value={data.email}
            onChange={(e) => handleChange(e)}
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="f_name">First Name</Label>
            <Input
              name="f_name"
              id="f_name"
              placeholder="E.g. john"
              value={data.f_name}
              onChange={(e) => handleChange(e)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="m_name">Middle Name</Label>
            <Input
              name="m_name"
              id="m_name"
              placeholder="E.g. dela"
              value={data.m_name}
              onChange={(e) => handleChange(e)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="l_name">Last Name</Label>
            <Input
              name="l_name"
              id="l_name"
              placeholder="E.g. cruz"
              value={data.l_name}
              onChange={(e) => handleChange(e)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="dob">Date of Birth</Label>
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    id="dob"
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !date && "text-muted-foreground"
                    )}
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
                  selected={date}
                  onSelect={setDate}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sex">Sex</Label>
            <Select
              id="sex"
              onValueChange={(value: string | null) => handleValueChange(value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select your sex" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {sex_options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="civil_status">Civil Status</Label>
            <Select id="civil_status">
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select your status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {civil_status_options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="contact_number">Contact Number</Label>
            <Input id="contact_number" placeholder="09123456789" />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="address">Address</Label>
          <Input id="address" placeholder="Poblacion, Dalaguete, Cebu" />
        </div>
      </div>

      {/* Roles & Permissions Section */}
      <div className="mt-4 space-y-6 rounded-lg border p-4">
        <div className="space-y-3">
          <Label className="text-base font-semibold">Roles</Label>
          <div className="grid grid-cols-2 gap-2">
            {rolePermissions.map((rp) => (
              <div key={rp.id} className="flex items-center gap-2">
                <Checkbox
                  id={rp.name}
                  onCheckedChange={(checked) =>
                    checked
                      ? setData((prev) => ({
                          ...prev,
                          role: [...prev.role, rp.id],
                        }))
                      : setData((prev) => ({
                          ...prev,
                          role: [...prev.role.filter((role) => role !== rp.id)],
                        }))
                  }
                />
                <Label htmlFor={rp.name} className="cursor-pointer capitalize">
                  {rp.name}
                </Label>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 border-t pt-4">
          <Label className="text-base font-semibold">Permissions</Label>
          {permissions.length !== 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {permissions.map((p) => (
                <div key={p.id} className="flex items-center gap-2">
                  <Checkbox id={p.name} />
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
      <Button type="submit" className="mt-4 w-full">
        Create Employee
      </Button>
    </form>
  )
}

export default EmployeeCreateForm;