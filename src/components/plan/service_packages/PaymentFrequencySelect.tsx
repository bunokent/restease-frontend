// components/plan/PaymentFrequencySelect.tsx
import { Check } from "lucide-react"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import type { PaymentFrequency } from "@/types/plan.type"

const FREQUENCY_OPTIONS: {
  value: PaymentFrequency
  label: string
  hint: string
}[] = [
  {
    value: "one_time_payment",
    label: "One-time Payment",
    hint: "Full payment upfront",
  },
  { value: "monthly", label: "Monthly", hint: "12 payments per year" },
  { value: "quarterly", label: "Quarterly", hint: "4 payments per year" },
  { value: "annually", label: "Annually", hint: "1 payment per year" },
]

interface PaymentFrequencySelectProps {
  value: PaymentFrequency[]
  onChange: (values: PaymentFrequency[]) => void
  error?: string
}

const PaymentFrequencySelect = ({
  value,
  onChange,
  error,
}: PaymentFrequencySelectProps) => {
  const toggle = (freq: PaymentFrequency) => {
    onChange(
      value.includes(freq) ? value.filter((f) => f !== freq) : [...value, freq]
    )
  }

  return (
    <div className="space-y-2">
      <Label>Available Payment Frequencies</Label>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {FREQUENCY_OPTIONS.map((opt) => {
          const isSelected = value.includes(opt.value)
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggle(opt.value)}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-3 text-left transition-all",
                isSelected
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "hover:border-primary/40 hover:bg-muted/50"
              )}
            >
              <div
                className={cn(
                  "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input"
                )}
              >
                {isSelected && <Check className="h-3 w-3" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{opt.label}</p>
                <p className="text-xs text-muted-foreground">{opt.hint}</p>
              </div>
            </button>
          )
        })}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

export default PaymentFrequencySelect
