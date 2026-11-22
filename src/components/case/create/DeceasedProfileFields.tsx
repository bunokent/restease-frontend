import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Lock } from "lucide-react"
import type { CreateFuneralCaseRequest } from "@/types/case.type"

/* ---------- Small field label with Required / Optional tags ---------- */

export const FieldLabel = ({
  children,
  required,
  optional,
}: {
  children: React.ReactNode
  required?: boolean
  optional?: boolean
}) => (
  <Label>
    {children}
    {required && <span className="ml-0.5 text-red-500">*</span>}
    {optional && !required && (
      <span className="ml-1.5 text-xs font-normal text-muted-foreground">
        (Optional)
      </span>
    )}
  </Label>
)

/* ---------- The fields ---------- */

type DeceasedField = keyof Pick<
  CreateFuneralCaseRequest,
  | "f_name"
  | "l_name"
  | "m_name"
  | "sex"
  | "dob"
  | "civil_status"
  | "place_of_death"
  | "religion"
  | "nationality"
  | "occupation"
  | "name_of_father"
  | "mother_maid_name"
  | "informant_name"
  | "relationship"
  | "phone_number"
  | "interment_type"
>

const SEX_LABELS: Record<string, string> = {
  male: "Male",
  female: "Female",
}

const CIVIL_STATUS_LABELS: Record<string, string> = {
  single: "Single",
  married: "Married",
  widow: "Widow",
  separated: "Separated",
}

const INTERMENT_TYPE_LABELS: Record<string, string> = {
  burial: "Burial",
  cremation: "Cremation",
}

interface Props {
  values: CreateFuneralCaseRequest
  onChange: <K extends DeceasedField>(
    key: K,
    value: CreateFuneralCaseRequest[K]
  ) => void
  errors?: Record<string, string>
  /**
   * True when the profile comes from a body retrieval record. The details
   * are owned by that record, so they are shown read-only here.
   */
  locked?: boolean
  /**
   * True when the deceased is the plan holder. The informant block (name,
   * phone, relationship) stays editable then — the client cannot be the
   * informant of their own funeral, so it starts blank and the user fills
   * it in (the informant name is required).
   */
  isPlanHolderDeceased?: boolean
}

const DeceasedProfileFields = ({
  values,
  onChange,
  errors,
  locked,
  isPlanHolderDeceased = false,
}: Props) => {
  return (
    <div className="space-y-4">
      {locked && (
        <div className="flex items-start gap-2 rounded-md border border-dashed bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            These details come from the selected body retrieval record and
            cannot be edited here.
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <FieldLabel required>First Name</FieldLabel>
          <Input
            placeholder="e.g. Juan"
            value={values.f_name ?? ""}
            onChange={(e) => onChange("f_name", e.target.value)}
            disabled={locked}
          />
          {errors?.f_name && (
            <p className="text-xs text-destructive">{errors.f_name}</p>
          )}
        </div>

        <div className="space-y-2">
          <FieldLabel required>Last Name</FieldLabel>
          <Input
            placeholder="e.g. Dela Cruz"
            value={values.l_name ?? ""}
            onChange={(e) => onChange("l_name", e.target.value)}
            disabled={locked}
          />
          {errors?.l_name && (
            <p className="text-xs text-destructive">{errors.l_name}</p>
          )}
        </div>

        <div className="space-y-2">
          <FieldLabel optional>Middle Name</FieldLabel>
          <Input
            placeholder="e.g. Santos"
            value={values.m_name ?? ""}
            onChange={(e) => onChange("m_name", e.target.value)}
            disabled={locked}
          />
        </div>

        <div className="space-y-2">
          <FieldLabel required>Sex</FieldLabel>
          <Select
            value={values.sex ?? ""}
            onValueChange={(v) => onChange("sex", v as typeof values.sex)}
            disabled={locked}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select sex">
                {SEX_LABELS[values.sex ?? ""] ?? null}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
            </SelectContent>
          </Select>
          {errors?.sex && (
            <p className="text-xs text-destructive">{errors.sex}</p>
          )}
        </div>

        <div className="space-y-2">
          <FieldLabel optional>Date of Birth</FieldLabel>
          <Input
            type="date"
            value={values.dob ?? ""}
            onChange={(e) => onChange("dob", e.target.value)}
            disabled={locked}
          />
          {errors?.dob && (
            <p className="text-xs text-destructive">{errors.dob}</p>
          )}
        </div>

        <div className="space-y-2">
          <FieldLabel optional>Civil Status</FieldLabel>
          <Select
            value={values.civil_status ?? "single"}
            onValueChange={(v) =>
              onChange("civil_status", v as typeof values.civil_status)
            }
            disabled={locked}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select civil status">
                {CIVIL_STATUS_LABELS[values.civil_status ?? "single"] ?? null}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="single">Single</SelectItem>
              <SelectItem value="married">Married</SelectItem>
              <SelectItem value="widow">Widow</SelectItem>
              <SelectItem value="separated">Separated</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <FieldLabel optional>Place of Death</FieldLabel>
          <Input
            placeholder="e.g. Manila"
            value={values.place_of_death ?? ""}
            onChange={(e) => onChange("place_of_death", e.target.value)}
            disabled={locked}
          />
        </div>

        <div className="space-y-2">
          <FieldLabel optional>Religion</FieldLabel>
          <Input
            placeholder="e.g. Roman Catholic"
            value={values.religion ?? ""}
            onChange={(e) => onChange("religion", e.target.value)}
            disabled={locked}
          />
        </div>

        <div className="space-y-2">
          <FieldLabel optional>Nationality</FieldLabel>
          <Input
            placeholder="e.g. Filipino"
            value={values.nationality ?? ""}
            onChange={(e) => onChange("nationality", e.target.value)}
            disabled={locked}
          />
        </div>

        <div className="space-y-2">
          <FieldLabel optional>Occupation</FieldLabel>
          <Input
            placeholder="e.g. Engineer"
            value={values.occupation ?? ""}
            onChange={(e) => onChange("occupation", e.target.value)}
            disabled={locked}
          />
        </div>

        <div className="space-y-2">
          <FieldLabel optional>Father's Name</FieldLabel>
          <Input
            placeholder="e.g. Robert Dela Cruz"
            value={values.name_of_father ?? ""}
            onChange={(e) => onChange("name_of_father", e.target.value)}
            disabled={locked}
          />
        </div>

        <div className="space-y-2">
          <FieldLabel optional>Mother's Maiden Name</FieldLabel>
          <Input
            placeholder="e.g. Maria Santos"
            value={values.mother_maid_name ?? ""}
            onChange={(e) => onChange("mother_maid_name", e.target.value)}
            disabled={locked}
          />
        </div>

        <div className="col-span-2 space-y-2">
          <FieldLabel optional>Relationship to Client</FieldLabel>
          <Input
            placeholder="e.g. Father, Mother, Spouse"
            value={values.relationship ?? ""}
            onChange={(e) => onChange("relationship", e.target.value)}
            disabled={locked && !isPlanHolderDeceased}
          />
        </div>

        <div className="col-span-2 space-y-2">
          <FieldLabel
            optional={!isPlanHolderDeceased}
            required={isPlanHolderDeceased}
          >
            Informant Name
          </FieldLabel>
          <Input
            placeholder="e.g. Juan Dela Cruz"
            value={values.informant_name ?? ""}
            onChange={(e) => onChange("informant_name", e.target.value)}
            disabled={locked && !isPlanHolderDeceased}
          />
          {errors?.informant_name && (
            <p className="text-xs text-destructive">{errors.informant_name}</p>
          )}
        </div>

        <div className="col-span-2 space-y-2">
          <FieldLabel optional>Informant Phone Number</FieldLabel>
          <Input
            type="tel"
            placeholder="e.g. 09123456789"
            value={values.phone_number ?? ""}
            onChange={(e) => onChange("phone_number", e.target.value)}
            disabled={locked && !isPlanHolderDeceased}
          />
          {errors?.phone_number && (
            <p className="text-xs text-destructive">{errors.phone_number}</p>
          )}
        </div>

        <div className="col-span-2 space-y-2">
          <FieldLabel required>Interment Type</FieldLabel>
          <Select
            value={values.interment_type ?? ""}
            onValueChange={(v) =>
              onChange("interment_type", v as typeof values.interment_type)
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select interment type">
                {INTERMENT_TYPE_LABELS[values.interment_type ?? ""] ?? null}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="burial">Burial</SelectItem>
              <SelectItem value="cremation">Cremation</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}

export default DeceasedProfileFields
