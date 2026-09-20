import * as React from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

import { toast } from "sonner"
import { fetchServicePackages } from "@/services/plan.service"
import type { ServicePackage } from "@/types/plan.type"

export interface NewPackageValue {
    service_package_id: number | null
    service_start_date: string
}

interface Props {
    value: NewPackageValue
    onChange: (next: NewPackageValue) => void
    errors?: Record<string, string>
}

const todayISO = () => {
    const d = new Date()
    const tzOffset = d.getTimezoneOffset() * 60000
    return new Date(d.getTime() - tzOffset).toISOString().split("T")[0]
}

const NewPackageForm = ({ value, onChange, errors }: Props) => {
    const [servicePackages, setServicePackages] = React.useState<ServicePackage[]>([])
    const [loading, setLoading] = React.useState(false)

    React.useEffect(() => {
        let cancelled = false
        setLoading(true)
        fetchServicePackages()
            .then((data: any) => {
                if (cancelled) return
                setServicePackages(Array.isArray(data) ? data : data.data ?? [])
            })
            .catch(() => {
                if (cancelled) return
                toast.error("Failed to load service packages")
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [])

    return (
        <div className="space-y-3">
            <div className="space-y-2">
                <Label className="text-xs font-medium">
                    Service Package <span className="text-red-500">*</span>
                </Label>
                <Select
                    value={value.service_package_id}
                    onValueChange={(v) =>
                        onChange({
                            ...value,
                            service_package_id: typeof v === "number" ? v : null,
                        })
                    }
                >
                    <SelectTrigger className="h-9 w-full">
                        <SelectValue placeholder="Select a service package">
                            {(current) => {
                                const selected = servicePackages.find(
                                    (p) => p.id === current,
                                )
                                return selected
                                    ? `${selected.name} — ₱${selected.price.toLocaleString()}`
                                    : "Select a service package"    
                            }}
                        </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                        {loading ? (
                            <SelectItem value={-1} disabled>
                                Loading packages…
                            </SelectItem>
                        ) : (
                            servicePackages.map((p) => (
                                <SelectItem key={p.id} value={p.id}>
                                    {p.name} — ₱{p.price.toLocaleString()}
                                </SelectItem>
                            ))
                        )}
                    </SelectContent>
                </Select>
                {errors?.["new_package.service_package_id"] && (
                    <p className="text-xs text-destructive">
                        {errors["new_package.service_package_id"]}
                    </p>
                )}
            </div>

            <div className="space-y-2">
                <Label className="text-xs font-medium">
                    Service Start Date <span className="text-red-500">*</span>
                </Label>
                <Input
                    type="date"
                    min={todayISO()}
                    value={value.service_start_date}
                    onChange={(e) =>
                        onChange({ ...value, service_start_date: e.target.value })
                    }
                    className="h-9"
                />
                {errors?.["new_package.service_start_date"] && (
                    <p className="text-xs text-destructive">
                        {errors["new_package.service_start_date"]}
                    </p>
                )}
                <p className="text-[11px] text-muted-foreground">
                    Payment is one-time and due on this date.
                </p>
            </div>
        </div>
    )
}

export default NewPackageForm