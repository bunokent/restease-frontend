import * as React from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import {
    Loader2,
    CheckCircle2,
    AlertTriangle,
    Banknote,
    Smartphone,
    Building2,
    CreditCard,
    FileCheck2,
    type LucideIcon,
} from "lucide-react"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

import type {
    ApproveFuneralCasePayload,
    CardType,
    PaymentMethod,
} from "@/types/case.type"

const PAYMENT_METHODS: {
    value: PaymentMethod
    label: string
    icon: LucideIcon
}[] = [
    { value: "cash", label: "Cash", icon: Banknote },
    { value: "gcash", label: "GCash", icon: Smartphone },
    { value: "bank_transfer", label: "Bank Transfer", icon: Building2 },
    { value: "card", label: "Card", icon: CreditCard },
    { value: "check", label: "Check", icon: FileCheck2 },
]

const CARD_TYPES: { value: CardType; label: string }[] = [
    { value: "visa", label: "Visa" },
    { value: "mastercard", label: "Mastercard" },
    { value: "jcb", label: "JCB" },
    { value: "other", label: "Other" },
]

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    caseNumber?: string | null
    loading?: boolean
    /** When true, the client package linked to this case is already fully
     *  paid. Approval proceeds with a normal confirmation. */
    isFullyPaid?: boolean
    /** When true, the case is a cremation whose package does not include
     *  cremation and no cremation additional expense has been recorded.
     *  Approval is blocked until the expense is added. */
    requiresCremationExpense?: boolean
    /** When true, the casket linked to this case has no stock, so the case
     *  cannot be approved until stock is replenished. */
    requiresCasketStock?: boolean
    onConfirm: (payload: ApproveFuneralCasePayload) => void | Promise<void>
}

type FieldErrors = Partial<
    Record<
        | "payment_date"
        | "account_name"
        | "reference_number"
        | "bank_name"
        | "card_type"
        | "check_number"
        | "check_date",
        string
    >
>

const todayISO = () => new Date().toISOString().slice(0, 10)

const ApproveCaseDialog = ({
    open,
    onOpenChange,
    caseNumber,
    loading = false,
    isFullyPaid = false,
    requiresCremationExpense = false,
    requiresCasketStock = false,
    onConfirm,
}: Props) => {
    const [note, setNote] = React.useState("")
    const [paymentMethod, setPaymentMethod] =
        React.useState<PaymentMethod>("cash")

    const [paymentDate, setPaymentDate] = React.useState("")
    const [accountName, setAccountName] = React.useState("")
    const [referenceNumber, setReferenceNumber] = React.useState("")
    const [bankName, setBankName] = React.useState("")
    const [cardType, setCardType] = React.useState<CardType | "">("")
    const [checkNumber, setCheckNumber] = React.useState("")
    const [checkDate, setCheckDate] = React.useState("")

    const [errors, setErrors] = React.useState<FieldErrors>({})
    const [submitting, setSubmitting] = React.useState(false)

    const busy = loading || submitting

    /* Reset everything when the dialog opens. */
    React.useEffect(() => {
        if (open) {
            setNote("")
            setPaymentMethod("cash")
            setPaymentDate(todayISO())
            setAccountName("")
            setReferenceNumber("")
            setBankName("")
            setCardType("")
            setCheckNumber("")
            setCheckDate("")
            setErrors({})
            setSubmitting(false)
        }
    }, [open])

    /*
     * Clear fields that are not relevant to the newly-selected method so
     * stale data from a previous method can't be submitted by accident.
     */
    React.useEffect(() => {
        setErrors({})

        if (paymentMethod === "cash") {
            // Keep paymentDate (defaults to today) but clear the rest.
            setAccountName("")
            setReferenceNumber("")
            setBankName("")
            setCardType("")
            setCheckNumber("")
            setCheckDate("")
        } else if (paymentMethod === "gcash") {
            setBankName("")
            setCardType("")
            setCheckNumber("")
            setCheckDate("")
        } else if (paymentMethod === "bank_transfer") {
            setCardType("")
            setCheckNumber("")
            setCheckDate("")
        } else if (paymentMethod === "card") {
            setBankName("")
            setCheckNumber("")
            setCheckDate("")
        } else if (paymentMethod === "check") {
            setReferenceNumber("")
            setCardType("")
        }
    }, [paymentMethod])

    // Ensure a non-cash method always has a payment date.
    React.useEffect(() => {
        if (paymentMethod !== "cash" && !paymentDate) {
            setPaymentDate(todayISO())
        }
    }, [paymentMethod, paymentDate])

    const validate = (): FieldErrors => {
        const next: FieldErrors = {}

        // Payment date is always required (cash falls back to today).
        const effectivePaymentDate =
            paymentMethod === "cash" ? paymentDate || todayISO() : paymentDate

        if (!effectivePaymentDate) {
            next.payment_date = "Payment date is required."
        }

        if (paymentMethod !== "cash" && !accountName.trim()) {
            next.account_name = "Account name is required."
        }

        if (
            (paymentMethod === "gcash" ||
                paymentMethod === "bank_transfer" ||
                paymentMethod === "card") &&
            !referenceNumber.trim()
        ) {
            next.reference_number = "Reference number is required."
        }

        if (
            (paymentMethod === "bank_transfer" ||
                paymentMethod === "check") &&
            !bankName.trim()
        ) {
            next.bank_name = "Bank name is required."
        }

        if (paymentMethod === "card" && !cardType) {
            next.card_type = "Card type is required."
        }

        if (paymentMethod === "check") {
            if (!checkNumber.trim()) {
                next.check_number = "Check number is required."
            }
            if (!checkDate) {
                next.check_date = "Check date is required."
            }
        }

        return next
    }

    const handleConfirm = async () => {
        if (busy) return

        const nextErrors = validate()
        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors)
            return
        }

        setErrors({})

        const payload: ApproveFuneralCasePayload = {
            payment_method: paymentMethod,

            // Cash: use today's date if the user didn't pick one.
            payment_date:
                paymentMethod === "cash"
                    ? paymentDate || todayISO()
                    : paymentDate || null,

            account_name:
                paymentMethod === "cash"
                    ? null
                    : accountName.trim() || null,

            reference_number:
                paymentMethod === "gcash" ||
                paymentMethod === "bank_transfer" ||
                paymentMethod === "card"
                    ? referenceNumber.trim() || null
                    : null,

            bank_name:
                paymentMethod === "bank_transfer" || paymentMethod === "check"
                    ? bankName.trim() || null
                    : null,

            card_type: paymentMethod === "card" ? cardType || null : null,

            check_number:
                paymentMethod === "check"
                    ? checkNumber.trim() || null
                    : null,

            check_date:
                paymentMethod === "check" ? checkDate || null : null,

            notes: note.trim() || null,
        }

        try {
            setSubmitting(true)
            await onConfirm(payload)
        } finally {
            setSubmitting(false)
        }
    }

    const paymentDetailsRequired = paymentMethod !== "cash"

    return (
        <Dialog
            open={open}
            onOpenChange={(o) => !busy && onOpenChange(o)}
        >
            <DialogContent className="max-w-xl! gap-0 overflow-hidden p-0">
                <DialogHeader className="space-y-3 border-b bg-muted/30 px-6 py-5">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                            <CheckCircle2 className="h-5 w-5" />
                        </div>

                        <div className="space-y-1">
                            <DialogTitle className="text-base font-semibold">
                                Approve Funeral Case
                            </DialogTitle>

                            <DialogDescription className="text-sm leading-relaxed">
                                {caseNumber ? (
                                    <>
                                        Approving{" "}
                                        <span className="font-medium text-foreground">
                                            {caseNumber}
                                        </span>{" "}
                                        will record a full payment and mark the
                                        package ready for use.
                                    </>
                                ) : (
                                    "Approving this case will record a full payment and mark the package ready for use."
                                )}
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-5">
                    {/* Warning */}
                    <div
                        role="alert"
                        className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
                    >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                            Approving this will update the <strong>client package status</strong> and lock further edits. Please verify that all details are correct before proceeding.
                        </span>
                    </div>

                    {!isFullyPaid && (
                        <div
                            role="alert"
                            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                        >
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>
                                Are you sure you want to proceed? Please confirm that the <strong>payment has already been received</strong>. Approving this case will <strong>record the full payment</strong> and mark the client package as <strong>ready for use</strong>.
                            </span>
                        </div>
                    )}

                    {requiresCremationExpense && (
                        <div
                            role="alert"
                            className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
                        >
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>
                                This cremation case cannot be approved yet:
                                the selected package does not include
                                cremation. Record a cremation additional
                                expense on this case first, then retry.
                            </span>
                        </div>
                    )}

                    {requiresCasketStock && (
                        <div
                            role="alert"
                            className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
                        >
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>
                                This case cannot be approved yet: the casket
                                linked to this case is out of stock. Replenish
                                casket stock before approving.
                            </span>
                        </div>
                    )}

                    {/* Payment Method */}
                    <div className="space-y-2">
                        <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Payment Method
                        </Label>

                        <div
                            role="radiogroup"
                            aria-label="Payment method"
                            className="grid grid-cols-2 gap-2 sm:grid-cols-3"
                        >
                            {PAYMENT_METHODS.map((m) => {
                                const Icon = m.icon
                                const selected = paymentMethod === m.value

                                return (
                                    <button
                                        key={m.value}
                                        type="button"
                                        role="radio"
                                        aria-checked={selected}
                                        disabled={busy}
                                        onClick={() => setPaymentMethod(m.value)}
                                        className={cn(
                                            "group flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-all",
                                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                                            "disabled:cursor-not-allowed disabled:opacity-60",
                                            selected
                                                ? "border-primary bg-primary/5 text-foreground shadow-sm ring-1 ring-primary/20"
                                                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-accent/50 hover:text-foreground",
                                        )}
                                    >
                                        <Icon
                                            className={cn(
                                                "h-4 w-4 shrink-0 transition-colors",
                                                selected
                                                    ? "text-primary"
                                                    : "text-muted-foreground group-hover:text-foreground",
                                            )}
                                        />
                                        <span className="truncate font-medium">
                                            {m.label}
                                        </span>
                                        {selected && (
                                            <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-primary" />
                                        )}
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {/* Payment Details */}
                    {paymentDetailsRequired && (
                        <div className="space-y-4 rounded-lg border bg-muted/20 p-4">
                            <div className="space-y-1">
                                <p className="text-sm font-medium">
                                    Payment Details
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Enter the details associated with this
                                    payment.
                                </p>
                            </div>

                            {/* Payment Date */}
                            <div className="space-y-2">
                                <Label htmlFor="payment-date">
                                    Payment Date
                                    <span className="ml-1 text-destructive">*</span>
                                </Label>
                                <Input
                                    id="payment-date"
                                    type="date"
                                    value={paymentDate}
                                    onChange={(e) => {
                                        setPaymentDate(e.target.value)
                                        if (errors.payment_date)
                                            setErrors((p) => ({
                                                ...p,
                                                payment_date: undefined,
                                            }))
                                    }}
                                    disabled={busy}
                                    aria-invalid={!!errors.payment_date}
                                    aria-describedby={
                                        errors.payment_date
                                            ? "payment-date-error"
                                            : undefined
                                    }
                                />
                                {errors.payment_date && (
                                    <p
                                        id="payment-date-error"
                                        className="text-xs text-destructive"
                                    >
                                        {errors.payment_date}
                                    </p>
                                )}
                            </div>

                            {/* GCash */}
                            {paymentMethod === "gcash" && (
                                <>
                                    <div className="space-y-2">
                                        <Label htmlFor="gcash-reference">
                                            Reference Number
                                            <span className="ml-1 text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="gcash-reference"
                                            value={referenceNumber}
                                            onChange={(e) => {
                                                setReferenceNumber(e.target.value)
                                                if (errors.reference_number)
                                                    setErrors((p) => ({
                                                        ...p,
                                                        reference_number: undefined,
                                                    }))
                                            }}
                                            placeholder="Enter GCash reference number"
                                            disabled={busy}
                                            aria-invalid={!!errors.reference_number}
                                        />
                                        {errors.reference_number && (
                                            <p className="text-xs text-destructive">
                                                {errors.reference_number}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="gcash-account">
                                            Sender / Account Name
                                            <span className="ml-1 text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="gcash-account"
                                            value={accountName}
                                            onChange={(e) => {
                                                setAccountName(e.target.value)
                                                if (errors.account_name)
                                                    setErrors((p) => ({
                                                        ...p,
                                                        account_name: undefined,
                                                    }))
                                            }}
                                            placeholder="Enter sender/account name"
                                            disabled={busy}
                                            aria-invalid={!!errors.account_name}
                                        />
                                        {errors.account_name && (
                                            <p className="text-xs text-destructive">
                                                {errors.account_name}
                                            </p>
                                        )}
                                    </div>
                                </>
                            )}

                            {/* Bank Transfer */}
                            {paymentMethod === "bank_transfer" && (
                                <>
                                    <div className="space-y-2">
                                        <Label htmlFor="bank-name">
                                            Bank Name
                                            <span className="ml-1 text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="bank-name"
                                            value={bankName}
                                            onChange={(e) => {
                                                setBankName(e.target.value)
                                                if (errors.bank_name)
                                                    setErrors((p) => ({
                                                        ...p,
                                                        bank_name: undefined,
                                                    }))
                                            }}
                                            placeholder="Enter bank name"
                                            disabled={busy}
                                            aria-invalid={!!errors.bank_name}
                                        />
                                        {errors.bank_name && (
                                            <p className="text-xs text-destructive">
                                                {errors.bank_name}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="bank-reference">
                                            Reference Number / Transaction ID
                                            <span className="ml-1 text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="bank-reference"
                                            value={referenceNumber}
                                            onChange={(e) => {
                                                setReferenceNumber(e.target.value)
                                                if (errors.reference_number)
                                                    setErrors((p) => ({
                                                        ...p,
                                                        reference_number: undefined,
                                                    }))
                                            }}
                                            placeholder="Enter transaction reference"
                                            disabled={busy}
                                            aria-invalid={!!errors.reference_number}
                                        />
                                        {errors.reference_number && (
                                            <p className="text-xs text-destructive">
                                                {errors.reference_number}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="bank-account">
                                            Sender / Account Name
                                            <span className="ml-1 text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="bank-account"
                                            value={accountName}
                                            onChange={(e) => {
                                                setAccountName(e.target.value)
                                                if (errors.account_name)
                                                    setErrors((p) => ({
                                                        ...p,
                                                        account_name: undefined,
                                                    }))
                                            }}
                                            placeholder="Enter sender/account name"
                                            disabled={busy}
                                            aria-invalid={!!errors.account_name}
                                        />
                                        {errors.account_name && (
                                            <p className="text-xs text-destructive">
                                                {errors.account_name}
                                            </p>
                                        )}
                                    </div>
                                </>
                            )}

                            {/* Card */}
                            {paymentMethod === "card" && (
                                <>
                                    <div className="space-y-2">
                                        <Label htmlFor="card-type">
                                            Card Type
                                            <span className="ml-1 text-destructive">*</span>
                                        </Label>

                                        <Select
                                            value={cardType || undefined}
                                            onValueChange={(value) => {
                                                setCardType(value as CardType)
                                                if (errors.card_type)
                                                    setErrors((p) => ({
                                                        ...p,
                                                        card_type: undefined,
                                                    }))
                                            }}
                                            disabled={busy}
                                        >
                                            <SelectTrigger
                                                id="card-type"
                                                aria-invalid={!!errors.card_type}
                                                className="w-full"
                                            >
                                                <SelectValue placeholder="Select card type" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {CARD_TYPES.map((c) => (
                                                    <SelectItem key={c.value} value={c.value}>
                                                        {c.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>

                                        {errors.card_type && (
                                            <p className="text-xs text-destructive">
                                                {errors.card_type}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="cardholder-name">
                                            Cardholder Name
                                            <span className="ml-1 text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="cardholder-name"
                                            value={accountName}
                                            onChange={(e) => {
                                                setAccountName(e.target.value)
                                                if (errors.account_name)
                                                    setErrors((p) => ({
                                                        ...p,
                                                        account_name: undefined,
                                                    }))
                                            }}
                                            placeholder="Enter cardholder name"
                                            disabled={busy}
                                            aria-invalid={!!errors.account_name}
                                        />
                                        {errors.account_name && (
                                            <p className="text-xs text-destructive">
                                                {errors.account_name}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="card-reference">
                                            Approval / Reference Number
                                            <span className="ml-1 text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="card-reference"
                                            value={referenceNumber}
                                            onChange={(e) => {
                                                setReferenceNumber(e.target.value)
                                                if (errors.reference_number)
                                                    setErrors((p) => ({
                                                        ...p,
                                                        reference_number: undefined,
                                                    }))
                                            }}
                                            placeholder="Enter approval/reference number"
                                            disabled={busy}
                                            aria-invalid={!!errors.reference_number}
                                        />
                                        {errors.reference_number && (
                                            <p className="text-xs text-destructive">
                                                {errors.reference_number}
                                            </p>
                                        )}
                                    </div>
                                </>
                            )}

                            {/* Check */}
                            {paymentMethod === "check" && (
                                <>
                                    <div className="space-y-2">
                                        <Label htmlFor="check-number">
                                            Check Number
                                            <span className="ml-1 text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="check-number"
                                            value={checkNumber}
                                            onChange={(e) => {
                                                setCheckNumber(e.target.value)
                                                if (errors.check_number)
                                                    setErrors((p) => ({
                                                        ...p,
                                                        check_number: undefined,
                                                    }))
                                            }}
                                            placeholder="Enter check number"
                                            disabled={busy}
                                            aria-invalid={!!errors.check_number}
                                        />
                                        {errors.check_number && (
                                            <p className="text-xs text-destructive">
                                                {errors.check_number}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="check-bank">
                                            Bank Name
                                            <span className="ml-1 text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="check-bank"
                                            value={bankName}
                                            onChange={(e) => {
                                                setBankName(e.target.value)
                                                if (errors.bank_name)
                                                    setErrors((p) => ({
                                                        ...p,
                                                        bank_name: undefined,
                                                    }))
                                            }}
                                            placeholder="Enter bank name"
                                            disabled={busy}
                                            aria-invalid={!!errors.bank_name}
                                        />
                                        {errors.bank_name && (
                                            <p className="text-xs text-destructive">
                                                {errors.bank_name}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="check-account">
                                            Payor / Account Name
                                            <span className="ml-1 text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="check-account"
                                            value={accountName}
                                            onChange={(e) => {
                                                setAccountName(e.target.value)
                                                if (errors.account_name)
                                                    setErrors((p) => ({
                                                        ...p,
                                                        account_name: undefined,
                                                    }))
                                            }}
                                            placeholder="Enter payor/account name"
                                            disabled={busy}
                                            aria-invalid={!!errors.account_name}
                                        />
                                        {errors.account_name && (
                                            <p className="text-xs text-destructive">
                                                {errors.account_name}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="check-date">
                                            Check Date
                                            <span className="ml-1 text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="check-date"
                                            type="date"
                                            value={checkDate}
                                            onChange={(e) => {
                                                setCheckDate(e.target.value)
                                                if (errors.check_date)
                                                    setErrors((p) => ({
                                                        ...p,
                                                        check_date: undefined,
                                                    }))
                                            }}
                                            disabled={busy}
                                            aria-invalid={!!errors.check_date}
                                        />
                                        {errors.check_date && (
                                            <p className="text-xs text-destructive">
                                                {errors.check_date}
                                            </p>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {/* Cash Information */}
                    {paymentMethod === "cash" && (
                        <div className="rounded-lg border bg-muted/20 px-4 py-3">
                            <p className="text-sm font-medium">Cash Payment</p>
                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                No additional payment details are required.
                                The payment will be recorded using the
                                current date unless you change the payment
                                date below.
                            </p>

                            <div className="mt-3 space-y-2">
                                <Label htmlFor="cash-payment-date">
                                    Payment Date
                                </Label>
                                <Input
                                    id="cash-payment-date"
                                    type="date"
                                    value={paymentDate}
                                    onChange={(e) =>
                                        setPaymentDate(e.target.value)
                                    }
                                    disabled={busy}
                                />
                            </div>
                        </div>
                    )}

                    {/* Notes */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label
                                htmlFor="approve-note"
                                className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
                            >
                                Note{" "}
                                <span className="font-normal normal-case text-muted-foreground/70">
                                    (optional)
                                </span>
                            </Label>
                            <span className="text-[11px] tabular-nums text-muted-foreground/70">
                                {note.length}/500
                            </span>
                        </div>

                        <Textarea
                            id="approve-note"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Add context for this approval…"
                            rows={3}
                            maxLength={500}
                            disabled={busy}
                            className="resize-none"
                        />
                    </div>
                </div>

                <DialogFooter className="mb-[-1px] flex-row items-center justify-end gap-2 border-t bg-muted/30 px-6 py-4">
                    <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => onOpenChange(false)}
                            disabled={busy}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="button"
                            onClick={handleConfirm}
                            disabled={busy || requiresCremationExpense || requiresCasketStock}
                            className="gap-1.5 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 focus-visible:ring-emerald-600"
                        >
                            {busy ? (
                                <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    Approving…
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Confirm Approval
                                </>
                            )}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default ApproveCaseDialog