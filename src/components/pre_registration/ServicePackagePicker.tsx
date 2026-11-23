import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import type { ServicePackage } from "@/types/plan.type"

interface Props {
    packages: ServicePackage[]
    value: number | null
    onChange: (packageId: number) => void
    error?: string
}

/** Service package dropdown used inside the pre-registration terms card. */
export default function ServicePackagePicker({ packages, value, onChange, error }: Props) {
    return (
        <div className="space-y-1.5">
            <Label htmlFor="pre-reg-package">
                Service package <span className="text-destructive">*</span>
            </Label>
            <Select
                value={value === null ? "" : String(value)}
                onValueChange={(selected) => {
                    if (selected) onChange(Number(selected))
                }}
            >
                <SelectTrigger id="pre-reg-package" className="w-full">
                    <SelectValue placeholder="Select a service package">
                        {(current) => {
                            const selected = packages.find(
                                (p) => String(p.id) === String(current),
                            )
                            return selected
                                ? `${selected.name} — ₱${Number(selected.price).toLocaleString()}`
                                : "Select a service package"
                        }}
                    </SelectValue>
                </SelectTrigger>
                <SelectContent>
                    {packages.map((item) => (
                        <SelectItem key={item.id} value={String(item.id)}>
                            {item.name} — ₱{Number(item.price).toLocaleString()}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {error ? (
                <p className="text-xs text-destructive" role="alert">
                    {error}
                </p>
            ) : (
                <p className="text-xs text-muted-foreground">
                    Staff will review your request before the package is activated.
                </p>
            )}
        </div>
    )
}
