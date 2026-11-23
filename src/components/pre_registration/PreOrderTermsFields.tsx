import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import type { PaymentFrequency } from "@/types/pre-registration.type"

const FREQUENCY_LABELS: Record<PaymentFrequency, string> = {
    monthly: "Monthly installments",
    one_time_payment: "One-time payment",
}

const TERM_OPTIONS = [1, 2, 3, 4, 5]

interface Props {
    frequencies: PaymentFrequency[]
    frequency: PaymentFrequency
    installmentTerm: number | null
    onFrequencyChange: (frequency: PaymentFrequency) => void
    onTermChange: (term: number | null) => void
}

/** Shared payment frequency + installment term (years) picker. */
export default function PreOrderTermsFields({
    frequencies,
    frequency,
    installmentTerm,
    onFrequencyChange,
    onTermChange,
}: Props) {
    return (
        <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
                <Label htmlFor="pre-reg-frequency">
                    Payment frequency <span className="text-destructive">*</span>
                </Label>
                <Select
                    value={frequency}
                    onValueChange={(value) => onFrequencyChange(value as PaymentFrequency)}
                >
                    <SelectTrigger id="pre-reg-frequency" className="w-full">
                        <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                    <SelectContent>
                        {frequencies.map((option) => (
                            <SelectItem key={option} value={option}>
                                {FREQUENCY_LABELS[option] ?? option}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {frequency === "monthly" && (
                <div className="space-y-1.5">
                    <Label htmlFor="pre-reg-term">
                        Payment terms (years) <span className="text-destructive">*</span>
                    </Label>
                    <Select
                        value={installmentTerm === null ? "" : String(installmentTerm)}
                        onValueChange={(value) => onTermChange(value ? Number(value) : null)}
                    >
                        <SelectTrigger id="pre-reg-term" className="w-full">
                            <SelectValue placeholder="Select term" />
                        </SelectTrigger>
                        <SelectContent>
                            {TERM_OPTIONS.map((years) => (
                                <SelectItem key={years} value={String(years)}>
                                    {years} {years === 1 ? "year" : "years"}
                                    {years > 1 ? ` (${years * 12} months)` : " (12 months)"}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            )}
        </div>
    )
}
