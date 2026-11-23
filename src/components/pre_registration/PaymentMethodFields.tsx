import { Banknote } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { ApprovalPaymentMethod } from "@/types/pre-registration.type"
import { paymentFieldsByMethod, type PaymentDetailField, type PaymentDetailsForm } from "./paymentDetails"

interface Props {
  method: ApprovalPaymentMethod
  value: PaymentDetailsForm
  onChange: (field: PaymentDetailField, value: string) => void
  disabled?: boolean
  invalidFields?: PaymentDetailField[]
}

/**
 * Renders only the invoice columns that apply to the selected payment method.
 * Cash intentionally renders no inputs.
 */
export default function PaymentMethodFields({
  method,
  value,
  onChange,
  disabled = false,
  invalidFields = [],
}: Props) {
  const fields = paymentFieldsByMethod[method]

  if (fields.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-dashed bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground">
        <Banknote className="h-4 w-4 shrink-0" />
        Cash payments need no additional details.
      </div>
    )
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.map((field) => {
        const invalid = invalidFields.includes(field.key)
        const inputId = `payment-${field.key}`

        return (
          <div key={field.key} className="space-y-1.5">
            <Label htmlFor={inputId} className="text-xs font-medium">
              {field.label}
              {field.required && <span className="ml-0.5 text-destructive">*</span>}
            </Label>
            <Input
              id={inputId}
              type={field.type ?? "text"}
              value={value[field.key]}
              onChange={(event) => onChange(field.key, event.target.value)}
              placeholder={field.placeholder}
              disabled={disabled}
              aria-invalid={invalid}
              className={invalid ? "border-destructive focus-visible:ring-destructive/30" : undefined}
            />
          </div>
        )
      })}
    </div>
  )
}
