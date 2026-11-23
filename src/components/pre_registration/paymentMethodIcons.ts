import { Banknote, Building2, CreditCard, FileText, Smartphone } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import type { ApprovalPaymentMethod } from "@/types/pre-registration.type"

export const PAYMENT_METHOD_ICONS: Record<ApprovalPaymentMethod, LucideIcon> = {
    cash: Banknote,
    gcash: Smartphone,
    card: CreditCard,
    credit_card: CreditCard,
    bank_transfer: Building2,
    check: FileText,
}
