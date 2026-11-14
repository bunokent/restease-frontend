import * as React from "react"
import { Label } from "@/components/ui/label.tsx"
import { Input } from "@/components/ui/input.tsx"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import { FieldError, highest_attainment_options } from "@/components/hris/EmployeeFormFields.tsx"
import type { EducationalBackgroundInput } from "@/types/hris.type.ts"

interface Props {
  education: EducationalBackgroundInput
  updateEducationalBackground: (
    field: keyof EducationalBackgroundInput,
    value: EducationalBackgroundInput[keyof EducationalBackgroundInput]
  ) => void
  errors?: Record<string, string[]> | null
}

export const EducationalBackgroundForm: React.FC<Props> = ({
  education,
  updateEducationalBackground,
  errors,
}) => {
  const attainment = education.highest_attainment

  const showDegree = attainment === "Vocational" || attainment === "College" || attainment === "Post Graduate"
  const showFieldOrStrand = attainment === "Senior High School" || attainment === "Vocational" || attainment === "College" || attainment === "Post Graduate"
  const showDetails = attainment !== "" && attainment !== "None"

  const isDegreeDropdown = attainment === "College" || attainment === "Post Graduate"
  const degreeOptions = attainment === "College" ? ["Associate", "Bachelor"] : attainment === "Post Graduate" ? ["Master's", "Doctorate"] : []

  const degreeLabel = attainment === "Vocational" ? "Certificate / Diploma" : "Degree / Program"
  const degreePlaceholder = attainment === "Vocational" ? "e.g. Certificate in Culinary Arts" : "e.g. Bachelor of Science"

  const isStrand = attainment === "Senior High School"
  const fieldKey = isStrand ? "strand" : "field_of_study"
  const fieldVal = isStrand ? (education.strand ?? "") : (education.field_of_study ?? "")
  const fieldLabel = isStrand ? "Strand / Track" : attainment === "Vocational" ? "Specialization" : "Field of Study"
  const fieldPlaceholder = isStrand ? "e.g. STEM, ABM, HUMSS, GAS" : attainment === "Vocational" ? "e.g. Welding, Automotive" : "e.g. Business Administration"
  const fieldErrorKey = `educational_background.${fieldKey}`

  const institutionPlaceholder = attainment === "Elementary"
    ? "e.g. Springfield Elementary School"
    : attainment === "High School"
      ? "e.g. Springfield High School"
      : attainment === "Senior High School"
        ? "e.g. Springfield Senior High"
        : attainment === "Vocational"
          ? "e.g. ABC Technical Institute"
          : attainment === "College"
            ? "e.g. University of the Philippines"
            : attainment === "Post Graduate"
              ? "e.g. Harvard University"
              : "School / University"

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div
        className="space-y-2 sm:col-span-2"
        data-field="educational_background.highest_attainment"
      >
        <Label>Highest Attainment</Label>
        <Select
          value={education.highest_attainment}
          onValueChange={(v) => {
            const val = v ?? ""
            updateEducationalBackground("highest_attainment", val)
            if (val === "None" || val === "") {
              updateEducationalBackground("degree_or_program", "")
              updateEducationalBackground("field_of_study", "")
              updateEducationalBackground("strand", "")
              updateEducationalBackground("institution", "")
              updateEducationalBackground("start_year", "")
              updateEducationalBackground("end_year", "")
              updateEducationalBackground("honors", "")
            }
          }}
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

      {showDetails && (
        <>
          {showDegree && (
            <div
              className="space-y-2"
              data-field="educational_background.degree_or_program"
            >
              <Label>{degreeLabel}</Label>
              {isDegreeDropdown ? (
                <Select
                  value={education.degree_or_program ?? ""}
                  onValueChange={(v) =>
                    updateEducationalBackground("degree_or_program", v ?? "")
                  }
                >
                  <SelectTrigger
                    className="w-full"
                    aria-invalid={!!errors?.["educational_background.degree_or_program"]}
                  >
                    <SelectValue placeholder="Select degree type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {degreeOptions.map((opt) => (
                        <SelectItem key={opt} value={opt}>
                          {opt}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  value={education.degree_or_program ?? ""}
                  onChange={(e) =>
                    updateEducationalBackground(
                      "degree_or_program",
                      e.target.value
                    )
                  }
                  placeholder={degreePlaceholder}
                  aria-invalid={!!errors?.["educational_background.degree_or_program"]}
                />
              )}
              <FieldError
                message={errors?.["educational_background.degree_or_program"]}
              />
            </div>
          )}

          {showFieldOrStrand && (
            <div
              className={`space-y-2 ${!showDegree ? "sm:col-span-2" : ""}`}
              data-field={`educational_background.${fieldKey}`}
            >
              <Label>{fieldLabel}</Label>
              <Input
                value={fieldVal}
                onChange={(e) =>
                  updateEducationalBackground(
                    fieldKey,
                    e.target.value
                  )
                }
                placeholder={fieldPlaceholder}
                aria-invalid={!!errors?.[fieldErrorKey]}
              />
              <FieldError
                message={errors?.[fieldErrorKey]}
              />
            </div>
          )}

          <div
            className="space-y-2 sm:col-span-2"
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
              placeholder={institutionPlaceholder}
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
              placeholder={attainment === "College" ? "e.g. Cum Laude" : "e.g. With Honors"}
              aria-invalid={!!errors?.["educational_background.honors"]}
            />
            <FieldError
              message={errors?.["educational_background.honors"]}
            />
          </div>
        </>
      )}
    </div>
  )
}
