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
import type { NewClientInline } from "@/types/case.type"

interface Props {
    values: NewClientInline
    onChange: <K extends keyof NewClientInline>(
        key: K,
        value: NewClientInline[K],
    ) => void
    errors: Record<string, string>
}

const NewClientFields = ({ values, onChange, errors }: Props) => {
    const err = (key: string) => errors[`new_client.${key}`]

    return (
        <div className="space-y-3">
            <div>
                <Label className="text-xs">
                    Full Name <span className="text-muted-foreground">(Last, First, Middle)</span>
                </Label>
                <Input
                    value={values.name}
                    onChange={(e) => onChange("name", e.target.value)}
                    placeholder="Dela Cruz, Juan, Santos"
                    className={err("name") ? "border-destructive" : ""}
                />
                {err("name") && (
                    <p className="mt-1 text-xs text-destructive">{err("name")}</p>
                )}
                <p className="mt-1 text-[11px] text-muted-foreground">
                    Format: <code>last_name, first_name, middle_name</code>
                </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <Label className="text-xs">Sex</Label>
                    <Select
                        value={values.sex}
                        onValueChange={(v) => onChange("sex", v as NewClientInline["sex"])}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="male">Male</SelectItem>
                            <SelectItem value="female">Female</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div>
                    <Label className="text-xs">Date of Birth</Label>
                    <Input
                        type="date"
                        value={values.dob}
                        onChange={(e) => onChange("dob", e.target.value)}
                        className={err("dob") ? "border-destructive" : ""}
                    />
                    {err("dob") && (
                        <p className="mt-1 text-xs text-destructive">{err("dob")}</p>
                    )}
                </div>
            </div>

            <div>
                <Label className="text-xs">Civil Status</Label>
                <Select
                    value={values.civil_status}
                    onValueChange={(v) =>
                        onChange("civil_status", v as NewClientInline["civil_status"])
                    }
                >
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="single">Single</SelectItem>
                        <SelectItem value="married">Married</SelectItem>
                        <SelectItem value="widowed">Widowed</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <div>
                <Label className="text-xs">Address</Label>
                <Input
                    value={values.address}
                    onChange={(e) => onChange("address", e.target.value)}
                    placeholder="123 Main St, Barangay, City"
                    className={err("address") ? "border-destructive" : ""}
                />
                {err("address") && (
                    <p className="mt-1 text-xs text-destructive">{err("address")}</p>
                )}
            </div>

            <div>
                <Label className="text-xs">Contact Number</Label>
                <Input
                    value={values.contact_number}
                    onChange={(e) => onChange("contact_number", e.target.value)}
                    placeholder="+63 912 345 6789"
                    className={err("contact_number") ? "border-destructive" : ""}
                />
                {err("contact_number") && (
                    <p className="mt-1 text-xs text-destructive">
                        {err("contact_number")}
                    </p>
                )}
            </div>

            <div>
                <Label className="text-xs">
                    Email <span className="text-muted-foreground">(optional)</span>
                </Label>
                <Input
                    type="email"
                    value={values.email ?? ""}
                    onChange={(e) => onChange("email", e.target.value)}
                    placeholder="client@example.com"
                    className={err("email") ? "border-destructive" : ""}
                />
                {err("email") && (
                    <p className="mt-1 text-xs text-destructive">{err("email")}</p>
                )}
                <p className="mt-1 text-[11px] text-muted-foreground">
                    If provided, a portal account and setup email will be sent.
                </p>
            </div>
        </div>
    )
}

export default NewClientFields