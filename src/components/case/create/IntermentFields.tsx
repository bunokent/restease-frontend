import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { FieldLabel } from "./DeceasedProfileFields"
import type { CreateFuneralCaseRequest } from "@/types/case.type"
import TimeField from "./TimeField"

type IntermentField = keyof Pick<
    CreateFuneralCaseRequest,
    | "address"
    | "interment_type"
    | "interment_date"
    | "interment_time"
    | "interment_place"
>

const INTERMENT_TYPE_LABELS: Record<string, string> = {
    burial: "Burial",
    cremation: "Cremation",
}

interface Props {
    values: CreateFuneralCaseRequest
    onChange: <K extends IntermentField>(
        key: K,
        value: CreateFuneralCaseRequest[K],
    ) => void
    errors?: Record<string, string>
}

const IntermentFields = ({ values, onChange, errors }: Props) => {
    const to12Hour = (value: string): string => {
        if (!value) return ""
        const [hStr, mStr] = value.split(":")
        const h = Number(hStr)
        if (isNaN(h)) return value
        const meridiem = h >= 12 ? "PM" : "AM"
        const h12 = h % 12 === 0 ? 12 : h % 12
        return `${String(h12).padStart(2, "0")}:${mStr} ${meridiem}`
    }
    return (
        <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
                <FieldLabel required>Address</FieldLabel>
                <Input
                    placeholder="e.g. 123 Main St, Barangay, City"
                    value={values.address ?? ""}
                    onChange={(e) => onChange("address", e.target.value)}
                />
                {errors?.address && (
                    <p className="text-xs text-destructive">{errors.address}</p>
                )}
            </div>

            <div className="space-y-2">
                <FieldLabel required>Interment Type</FieldLabel>
                <Select
                    value={values.interment_type}
                    onValueChange={(v) =>
                        onChange("interment_type", v as typeof values.interment_type)
                    }
                >
                    <SelectTrigger>
                         <SelectValue placeholder="Select interment type">
                            {INTERMENT_TYPE_LABELS[values.interment_type ?? "burial"] ?? null}
                        </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="burial">Burial</SelectItem>
                        <SelectItem value="cremation">Cremation</SelectItem>
                    </SelectContent>
                </Select>
                {errors?.interment_type && (
                    <p className="text-xs text-destructive">
                        {errors.interment_type}
                    </p>
                )}
            </div>

            <div className="space-y-2">
                <FieldLabel optional>Interment Date</FieldLabel>
                <Input
                    type="date"
                    value={values.interment_date ?? ""}
                    onChange={(e) => onChange("interment_date", e.target.value)}
                />
                {errors?.interment_date && (
                    <p className="text-xs text-destructive">
                        {errors.interment_date}
                    </p>
                )}
            </div>

            <div className="space-y-2">
                <TimeField
                    value={values.interment_time ?? ""}
                    onChange={(next) => onChange("interment_time", next)}
                    error={errors?.interment_time}
                />
            </div>

            <div className="space-y-2">
                <FieldLabel optional>Interment Place</FieldLabel>
                <Input
                    placeholder="e.g. Manila Memorial Park"
                    value={values.interment_place ?? ""}
                    onChange={(e) => onChange("interment_place", e.target.value)}
                />
                {errors?.interment_place && (
                    <p className="text-xs text-destructive">
                        {errors.interment_place}
                    </p>
                )}
            </div>
        </div>
    )
}

export default IntermentFields