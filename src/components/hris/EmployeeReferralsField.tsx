/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { Plus, Search, Trash2, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Switch } from "@/components/ui/switch.tsx"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import { FieldError } from "@/components/hris/EmployeeFormFields.tsx"
import type { ReferralInput } from "@/types/hris.type.ts"
import { cn } from "@/lib/utils.ts"

/**
 * The employee fields the referral picker needs. The API returns a trimmed
 * list — no personal data beyond the name and code.
 */
export interface ReferralEmployeeOption {
  id: string
  code: string | null
  f_name: string
  m_name: string | null
  l_name: string
  employment_status: string
}

export const referral_type_options = ["internal", "external"] as const

export const emptyReferral = (): ReferralInput => ({
  type: "",
  referred_employee_id: "",
  referral_name: "",
  referral_contact_number: "",
})

const employeeOptionLabel = (employee: ReferralEmployeeOption): string =>
  `${employee.l_name}, ${employee.f_name}${
    employee.m_name ? ` ${employee.m_name}` : ""
  }`

const typeLabel = (type: string): string => {
  if (type === "internal") return "Internal (another employee)"
  if (type === "external") return "External (outside the company)"

  return "Select referral type"
}

interface Props {
  referrals: ReferralInput[]
  employees: ReferralEmployeeOption[]
  errors?: Record<string, string[]> | null
  disabled?: boolean
  onChange: (referrals: ReferralInput[]) => void
}

/**
 * The optional referrals section shared by the create and edit employee
 * dialogs, so both forms store and validate referrals identically.
 */
const EmployeeReferralsField = ({
  referrals,
  employees,
  errors,
  disabled,
  onChange,
}: Props) => {
  const addReferral = () => onChange([...referrals, emptyReferral()])

  const removeReferral = (index: number) =>
    onChange(referrals.filter((_, i) => i !== index))

  const updateReferral = (
    index: number,
    field: keyof ReferralInput,
    value: string
  ) => {
    const next = [...referrals]

    // Switching type clears the fields that no longer apply, so a leftover
    // internal id or external name can never be submitted by accident.
    if (field === "type") {
      next[index] = {
        id: next[index].id,
        type: value as ReferralInput["type"],
        referred_employee_id: "",
        referral_name: "",
        referral_contact_number: "",
      }
    } else {
      next[index] = { ...next[index], [field]: value }
    }

    onChange(next)
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <h3 className="flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            <UserPlus className="h-4 w-4" />
            Referrals
          </h3>
          <p className="text-xs text-muted-foreground">
            Optional — who referred this employee, internally or externally.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addReferral}
          disabled={disabled}
        >
          <Plus className="mr-1 h-4 w-4" />
          Add Referral
        </Button>
      </div>

      {referrals.length === 0 && (
        <p className="text-sm text-muted-foreground">No referrals added.</p>
      )}

      {referrals.map((referral, index) => (
        <div
          key={referral.id ?? `new-referral-${index}`}
          className="space-y-4 rounded-lg border p-4"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Referral #{index + 1}</p>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => removeReferral(index)}
              aria-label={`Remove referral #${index + 1}`}
              disabled={disabled}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2" data-field={`referrals.${index}.type`}>
              <Label>Referral Type</Label>
              <Select
                value={referral.type}
                onValueChange={(value) =>
                  updateReferral(index, "type", value ?? "")
                }
                disabled={disabled}
              >
                <SelectTrigger
                  id={`referrals-${index}-type`}
                  className="w-full"
                  aria-invalid={!!errors?.[`referrals.${index}.type`]}
                >
                  <SelectValue placeholder="Select referral type">
                    {(value) => typeLabel(String(value ?? ""))}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {referral_type_options.map((option) => (
                      <SelectItem key={option} value={option}>
                        {typeLabel(option)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldError message={errors?.[`referrals.${index}.type`]} />
            </div>

            {referral.type === "internal" && (
              <div
                className="space-y-2"
                data-field={`referrals.${index}.referred_employee_id`}
              >
                <Label>Referred Employee</Label>
                <Select
                  value={referral.referred_employee_id ?? ""}
                  onValueChange={(value) =>
                    updateReferral(index, "referred_employee_id", value ?? "")
                  }
                  disabled={disabled}
                >
                  <SelectTrigger
                    id={`referrals-${index}-employee`}
                    className="w-full"
                    aria-invalid={
                      !!errors?.[`referrals.${index}.referred_employee_id`]
                    }
                  >
                    <SelectValue placeholder="Select an employee">
                      {(value) => {
                        const selected = employees.find(
                          (employee) => employee.id === String(value ?? "")
                        )

                        return selected
                          ? employeeOptionLabel(selected)
                          : "Select an employee"
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {employees.map((employee) => (
                        <SelectItem key={employee.id} value={employee.id}>
                          {employeeOptionLabel(employee)}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FieldError
                  message={
                    errors?.[`referrals.${index}.referred_employee_id`]
                  }
                />
              </div>
            )}

            {referral.type === "external" && (
              <>
                <div
                  className="space-y-2"
                  data-field={`referrals.${index}.referral_name`}
                >
                  <Label>Referral Name</Label>
                  <Input
                    value={referral.referral_name ?? ""}
                    onChange={(e) =>
                      updateReferral(index, "referral_name", e.target.value)
                    }
                    placeholder="e.g. Juan Dela Cruz"
                    aria-invalid={
                      !!errors?.[`referrals.${index}.referral_name`]
                    }
                    disabled={disabled}
                  />
                  <FieldError
                    message={errors?.[`referrals.${index}.referral_name`]}
                  />
                </div>
                <div
                  className="space-y-2"
                  data-field={`referrals.${index}.referral_contact_number`}
                >
                  <Label>Referral Contact Number</Label>
                  <Input
                    value={referral.referral_contact_number ?? ""}
                    onChange={(e) =>
                      updateReferral(
                        index,
                        "referral_contact_number",
                        e.target.value
                      )
                    }
                    placeholder="09123456789"
                    aria-invalid={
                      !!errors?.[
                        `referrals.${index}.referral_contact_number`
                      ]
                    }
                    disabled={disabled}
                  />
                  <FieldError
                    message={
                      errors?.[`referrals.${index}.referral_contact_number`]
                    }
                  />
                </div>
              </>
            )}
          </div>
        </div>
      ))}
    </section>
  )
}

export default EmployeeReferralsField
