import type {
  ApprovalPaymentMethod,
  ApprovePreRegistrationRequest,
  PreRegistrationPayment,
} from "@/types/pre-registration.type"

/**
 * The optional columns on `payment_invoices` that describe how a payment was
 * made. Only the fields relevant to the chosen method are collected/shown;
 * cash has none.
 */
export type PaymentDetailField =
  | "account_name"
  | "reference_number"
  | "bank_name"
  | "card_type"
  | "check_number"
  | "check_date"

export type PaymentDetailsForm = Record<PaymentDetailField, string>

export interface PaymentFieldConfig {
  key: PaymentDetailField
  label: string
  placeholder: string
  type?: "text" | "date"
  required?: boolean
}

export const PAYMENT_METHOD_LABELS: Record<ApprovalPaymentMethod, string> = {
  cash: "Cash",
  gcash: "GCash",
  card: "Card",
  credit_card: "Credit card",
  bank_transfer: "Bank transfer",
  check: "Check",
}

const ALL_DETAIL_FIELDS: PaymentDetailField[] = [
  "account_name",
  "reference_number",
  "bank_name",
  "card_type",
  "check_number",
  "check_date",
]

export const paymentFieldsByMethod: Record<ApprovalPaymentMethod, PaymentFieldConfig[]> = {
  cash: [],
  gcash: [
    {
      key: "account_name",
      label: "Account name",
      placeholder: "Name on the GCash account",
      required: true,
    },
    {
      key: "reference_number",
      label: "Reference number",
      placeholder: "GCash transaction reference",
      required: true,
    },
  ],
  bank_transfer: [
    { key: "bank_name", label: "Bank name", placeholder: "e.g. BDO", required: true },
    {
      key: "account_name",
      label: "Account name",
      placeholder: "Name on the bank account",
      required: true,
    },
    {
      key: "reference_number",
      label: "Reference number",
      placeholder: "Bank transaction reference",
      required: true,
    },
  ],
  card: [
    {
      key: "card_type",
      label: "Card type",
      placeholder: "e.g. Visa, Mastercard, Debit",
      required: true,
    },
    {
      key: "reference_number",
      label: "Reference number",
      placeholder: "Card transaction reference",
      required: true,
    },
  ],
  credit_card: [
    {
      key: "card_type",
      label: "Card type",
      placeholder: "e.g. Visa, Mastercard",
      required: true,
    },
    {
      key: "reference_number",
      label: "Reference number",
      placeholder: "Card transaction reference",
      required: true,
    },
  ],
  check: [
    { key: "bank_name", label: "Bank name", placeholder: "e.g. BDO", required: true },
    { key: "check_number", label: "Check number", placeholder: "e.g. 0001234", required: true },
    { key: "check_date", label: "Check date", placeholder: "", type: "date", required: true },
  ],
}

export const emptyPaymentDetails = (): PaymentDetailsForm => ({
  account_name: "",
  reference_number: "",
  bank_name: "",
  card_type: "",
  check_number: "",
  check_date: "",
})

/** Every method-specific column is sent (null when unused) so switching
 * methods never leaves stale values on the invoice. Cash sends all nulls. */
export const paymentDetailsPayload = (
  method: ApprovalPaymentMethod,
  form: PaymentDetailsForm
): Pick<
  ApprovePreRegistrationRequest,
  "account_name" | "reference_number" | "bank_name" | "card_type" | "check_number" | "check_date"
> => {
  const payload = Object.fromEntries(
    ALL_DETAIL_FIELDS.map((field) => [field, null])
  ) as Record<PaymentDetailField, string | null>

  for (const field of paymentFieldsByMethod[method]) {
    payload[field.key] = form[field.key].trim() || null
  }

  return payload
}

export const validatePaymentDetails = (
  method: ApprovalPaymentMethod,
  form: PaymentDetailsForm
): string[] =>
  paymentFieldsByMethod[method]
    .filter((field) => field.required && !form[field.key].trim())
    .map((field) => `${field.label} is required for ${PAYMENT_METHOD_LABELS[method]}.`)

export interface PaymentDetailRow {
  label: string
  value: string
}

/** Read-only view of the details stored on the invoice. */
export const paymentDetailRows = (
  payment: PreRegistrationPayment | null | undefined
): PaymentDetailRow[] => {
  if (!payment?.payment_method || payment.payment_method === "cash") return []

  return paymentFieldsByMethod[payment.payment_method]
    .map((field) => ({
      label: field.label,
      value: String(payment[field.key] ?? "").trim(),
    }))
    .filter((row) => row.value.length > 0)
}
