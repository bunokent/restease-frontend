import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { FieldLabel } from "./DeceasedProfileFields"

/* ---------- Time helpers ---------- */

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1) // 1..12
const MINUTES = [0, 15, 30, 45]                            // 15-min increments
const MERIDIEMS = ["AM", "PM"] as const
type Meridiem = typeof MERIDIEMS[number]

/** Parse "14:30" → { hour: 2, minute: 30, meridiem: "PM" } */
const parse24 = (value?: string | null) => {
    if (!value) return { hour: 12, minute: 0, meridiem: "AM" as Meridiem }
    const [hStr, mStr] = value.split(":")
    const h = Number(hStr)
    const m = Number(mStr)
    if (isNaN(h) || isNaN(m)) return { hour: 12, minute: 0, meridiem: "AM" as Meridiem }
    const meridiem: Meridiem = h >= 12 ? "PM" : "AM"
    const h12 = h % 12 === 0 ? 12 : h % 12
    return { hour: h12, minute: m, meridiem }
}

/** Build "14:30" from { hour: 2, minute: 30, meridiem: "PM" } */
const to24 = (hour: number, minute: number, meridiem: Meridiem) => {
    let h = hour % 12
    if (meridiem === "PM") h += 12
    return `${String(h).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
}

/* ---------- Component ---------- */

interface TimeFieldProps {
    value: string | null | undefined
    onChange: (next: string) => void
    error?: string
}

const TimeField = ({ value, onChange, error }: TimeFieldProps) => {
    const { hour, minute, meridiem } = parse24(value)

    const update = (patch: Partial<{ hour: number; minute: number; meridiem: Meridiem }>) => {
        onChange(
            to24(
                patch.hour ?? hour,
                patch.minute ?? minute,
                patch.meridiem ?? meridiem,
            ),
        )
    }

    return (
        <div className="space-y-2">
            <FieldLabel optional>Interment Time</FieldLabel>

            <div className="flex items-center gap-2">
                <Select
                    value={String(hour)}
                    onValueChange={(v) => update({ hour: Number(v) })}
                >
                    <SelectTrigger className="h-10 flex-1">
                        <SelectValue>{String(hour).padStart(2, "0")}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                        {HOURS.map((h) => (
                            <SelectItem key={h} value={String(h)}>
                                {String(h).padStart(2, "0")}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <span className="text-muted-foreground">:</span>

                <Select
                    value={String(minute)}
                    onValueChange={(v) => update({ minute: Number(v) })}
                >
                    <SelectTrigger className="h-10 flex-1">
                        <SelectValue>
                            {String(minute).padStart(2, "0")}
                        </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                        {MINUTES.map((m) => (
                            <SelectItem key={m} value={String(m)}>
                                {String(m).padStart(2, "0")}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <Select
                    value={meridiem}
                    onValueChange={(v) => update({ meridiem: v as Meridiem })}
                >
                    <SelectTrigger className="h-10 w-[80px]">
                        <SelectValue>{meridiem}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                        {MERIDIEMS.map((m) => (
                            <SelectItem key={m} value={m}>
                                {m}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <p className="text-[11px] text-muted-foreground">
                {String(hour).padStart(2, "0")}:{String(minute).padStart(2, "0")} {meridiem}
            </p>

            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    )
}

export default TimeField