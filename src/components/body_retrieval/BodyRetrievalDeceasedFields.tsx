import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import type {
    DeceasedCivilStatus,
    DeceasedSex,
} from "@/types/bodyRetrieval.type"

export interface DeceasedValues {
    f_name: string
    l_name: string
    m_name?: string | null
    sex: DeceasedSex
    dob?: string | null
    civil_status?: DeceasedCivilStatus | null
    place_of_death?: string | null
    religion?: string | null
    nationality?: string | null
    occupation?: string | null
    name_of_father?: string | null
    mother_maid_name?: string | null
    relationship?: string | null
    informant_name?: string | null
    phone_number?: string | null
}

export type DeceasedField = keyof DeceasedValues

const FieldLabel = ({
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

interface Props {
    values: DeceasedValues
    onChange: (key: DeceasedField, value: string) => void
    errors?: Record<string, string>
}

const BodyRetrievalDeceasedFields = ({ values, onChange, errors }: Props) => {
    return (
        <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
                <FieldLabel required>First Name</FieldLabel>
                <Input
                    placeholder="e.g. Juan"
                    value={values.f_name}
                    onChange={(e) => onChange("f_name", e.target.value)}
                />
                {errors?.f_name && (
                    <p className="text-xs text-destructive">{errors.f_name}</p>
                )}
            </div>

            <div className="space-y-2">
                <FieldLabel required>Last Name</FieldLabel>
                <Input
                    placeholder="e.g. Dela Cruz"
                    value={values.l_name}
                    onChange={(e) => onChange("l_name", e.target.value)}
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
                />
            </div>

            <div className="space-y-2">
                <FieldLabel required>Sex</FieldLabel>
                <Select
                    value={values.sex}
                    onValueChange={(v) => v && onChange("sex", v)}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Select sex">
                            {SEX_LABELS[values.sex] ?? null}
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
                />
                {errors?.dob && (
                    <p className="text-xs text-destructive">{errors.dob}</p>
                )}
            </div>

            <div className="space-y-2">
                <FieldLabel optional>Civil Status</FieldLabel>
                <Select
                    value={values.civil_status ?? "single"}
                    onValueChange={(v) => v && onChange("civil_status", v)}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Select civil status">
                            {CIVIL_STATUS_LABELS[values.civil_status ?? "single"] ??
                                null}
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
                />
            </div>

            <div className="space-y-2">
                <FieldLabel optional>Religion</FieldLabel>
                <Input
                    placeholder="e.g. Roman Catholic"
                    value={values.religion ?? ""}
                    onChange={(e) => onChange("religion", e.target.value)}
                />
            </div>

            <div className="space-y-2">
                <FieldLabel optional>Nationality</FieldLabel>
                <Input
                    placeholder="e.g. Filipino"
                    value={values.nationality ?? ""}
                    onChange={(e) => onChange("nationality", e.target.value)}
                />
            </div>

            <div className="space-y-2">
                <FieldLabel optional>Occupation</FieldLabel>
                <Input
                    placeholder="e.g. Engineer"
                    value={values.occupation ?? ""}
                    onChange={(e) => onChange("occupation", e.target.value)}
                />
            </div>

            <div className="space-y-2">
                <FieldLabel optional>Father's Name</FieldLabel>
                <Input
                    placeholder="e.g. Robert Dela Cruz"
                    value={values.name_of_father ?? ""}
                    onChange={(e) => onChange("name_of_father", e.target.value)}
                />
            </div>

            <div className="space-y-2">
                <FieldLabel optional>Mother's Maiden Name</FieldLabel>
                <Input
                    placeholder="e.g. Maria Santos"
                    value={values.mother_maid_name ?? ""}
                    onChange={(e) => onChange("mother_maid_name", e.target.value)}
                />
            </div>

            <div className="space-y-2">
                <FieldLabel optional>Relationship to Client</FieldLabel>
                <Input
                    placeholder="e.g. Father, Mother, Spouse"
                    value={values.relationship ?? ""}
                    onChange={(e) => onChange("relationship", e.target.value)}
                />
            </div>

            <div className="space-y-2">
                <FieldLabel optional>Informant's Name</FieldLabel>
                <Input
                    placeholder="e.g. Maria Dela Cruz"
                    value={values.informant_name ?? ""}
                    onChange={(e) => onChange("informant_name", e.target.value)}
                />
            </div>

            <div className="space-y-2">
                <FieldLabel optional>Informant's Phone</FieldLabel>
                <Input
                    placeholder="e.g. 0917 123 4567"
                    value={values.phone_number ?? ""}
                    onChange={(e) => onChange("phone_number", e.target.value)}
                />
            </div>
        </div>
    )
}

export default BodyRetrievalDeceasedFields
