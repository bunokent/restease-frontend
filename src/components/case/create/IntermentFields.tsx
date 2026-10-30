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

type IntermentField = keyof Pick<
    CreateFuneralCaseRequest,
    | "address"
    | "interment_type"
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
        </div>
    )
}

export default IntermentFields