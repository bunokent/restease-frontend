import { useState } from "react"
import {
    AlertCircle,
    Ban,
    CalendarClock,
    CheckCircle2,
    Loader2,
    Package,
    UserRound,
    Wallet,
    XCircle,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type {
    ApprovalPaymentMethod,
    ApprovePreRegistrationRequest,
    PreRegistration,
} from "@/types/pre-registration.type"
import PaymentMethodFields from "./PaymentMethodFields"
import { PAYMENT_METHOD_ICONS } from "./paymentMethodIcons"
import {
    emptyPaymentDetails,
    PAYMENT_METHOD_LABELS,
    paymentDetailRows,
    paymentDetailsPayload,
    paymentFieldsByMethod,
    validatePaymentDetails,
    type PaymentDetailField,
    type PaymentDetailsForm,
} from "./paymentDetails"

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    preRegistration: PreRegistration | null
    loading: boolean
    busy: boolean
    onApprove: (payload: ApprovePreRegistrationRequest) => Promise<void> | void
    onReject: (reason: string) => Promise<void> | void
}

const METHODS: ApprovalPaymentMethod[] = [
    "cash",
    "gcash",
    "bank_transfer",
    "card",
    "check",
]

const formatAmount = (value?: string | number | null) => {
    const amount = Number(String(value ?? "0").replace(/,/g, ""))
    return Number.isFinite(amount)
        ? `₱${amount.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : "—"
}

// Strip ₱, commas, and spaces so values like "150,000.00" parse correctly
const parsePrice = (value: string | number | null | undefined): number => {
    if (value === null || value === undefined) return 0
    if (typeof value === "number") return value
    const cleaned = String(value).replace(/[₱,\s]/g, "")
    const num = parseFloat(cleaned)
    return isNaN(num) ? 0 : num
}

const round2 = (value: number) => Math.round(value * 100) / 100

export default function ReviewDialog({
    open,
    onOpenChange,
    preRegistration,
    loading,
    busy,
    onApprove,
    onReject,
}: Props) {
    const [decision, setDecision] = useState<"approve" | "reject">("approve")
    const [remarks, setRemarks] = useState("")
    const [rejectionReason, setRejectionReason] = useState("")
    const [paymentMethod, setPaymentMethod] = useState<ApprovalPaymentMethod>("cash")
    const [paymentDetails, setPaymentDetails] = useState<PaymentDetailsForm>(emptyPaymentDetails)
    const [paymentNotes, setPaymentNotes] = useState("")
    const [errors, setErrors] = useState<string[]>([])
    const [invalidFields, setInvalidFields] = useState<PaymentDetailField[]>([])
    const [confirmOpen, setConfirmOpen] = useState(false)

    const isPending = preRegistration?.status === "pending"
    const payment = preRegistration?.initial_payment
    const paymentRows = paymentDetailRows(payment)

    const sp = preRegistration?.service_package ?? null
    const oneTimeDiscount = parsePrice(sp?.one_time_payment_discount ?? 0)
    const hasOneTimeDiscount =
      !isNaN(oneTimeDiscount) &&
      oneTimeDiscount > 0 &&
      sp?.available_payment_frequencies?.includes("one_time_payment") &&
      preRegistration?.payment_frequency === "one_time_payment"
    const packagePrice = hasOneTimeDiscount
      ? round2(Number(sp?.price ?? 0) * (1 - oneTimeDiscount / 100))
      : Number(sp?.price ?? 0)

    const handleDetailChange = (field: PaymentDetailField, value: string) => {
        setPaymentDetails((previous) => ({ ...previous, [field]: value }))
        setInvalidFields((previous) => previous.filter((item) => item !== field))
        setErrors([])
    }

    const requestConfirm = () => {
        if (!preRegistration || busy) return

        if (decision === "reject") {
            if (!rejectionReason.trim()) {
                setErrors(["A rejection reason is required."])
                return
            }
            setErrors([])
            setConfirmOpen(true)
            return
        }

        const validationErrors = validatePaymentDetails(paymentMethod, paymentDetails)
        const invalid = paymentFieldsByMethod[paymentMethod]
            .filter((field) => field.required && !paymentDetails[field.key].trim())
            .map((field) => field.key)

        setErrors(validationErrors)
        setInvalidFields(invalid)
        if (validationErrors.length > 0) return

        setConfirmOpen(true)
    }

    const confirm = async () => {
        if (!preRegistration) return
        setConfirmOpen(false)

        if (decision === "reject") {
            await onReject(rejectionReason.trim())
            return
        }

        await onApprove({
            remarks: remarks.trim() || null,
            payment_method: paymentMethod,
            ...paymentDetailsPayload(paymentMethod, paymentDetails),
            notes: paymentNotes.trim() || null,
        })
    }

    const applicant = preRegistration?.applicant_type === "visitor"
        ? preRegistration
        : preRegistration?.client

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="flex max-h-[90vh] max-w-4xl! flex-col gap-0 overflow-hidden p-0">
                    <DialogHeader className="border-b px-6 py-5 pr-12">
                        <div className="flex flex-wrap items-center gap-2">
                            <DialogTitle className="text-xl font-semibold">
                                {preRegistration?.applicant_name || "Pre-registration details"}
                            </DialogTitle>
                            {preRegistration && (
                                <Badge
                                    variant="outline"
                                    className={cn(
                                        "capitalize",
                                        preRegistration.status === "pending" &&
                                            "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
                                        preRegistration.status === "approved" &&
                                            "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300",
                                        preRegistration.status === "rejected" &&
                                            "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300",
                                        preRegistration.status === "cancelled" &&
                                            "border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/50 dark:text-zinc-200"
                                    )}
                                >
                                    {preRegistration.status}
                                </Badge>
                            )}
                        </div>
                        <DialogDescription>
                            {isPending
                                ? preRegistration?.applicant_type === "visitor"
                                    ? "Approving creates the client record, portal account (when an email was supplied), package and initial payment."
                                    : "Approving adds the package to the client's account and records its initial payment."
                                : preRegistration?.status === "cancelled"
                                    ? "The client cancelled this pre-order before it was reviewed."
                                    : "Submitted request and its review outcome. This decision is final."}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
                        {loading || !preRegistration ? (
                            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                                <Loader2 className="h-5 w-5 animate-spin" />
                                Loading details…
                            </div>
                        ) : (
                            <>
                                <Section icon={UserRound} title="Applicant">
                                    <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                                        <Field label="Applicant type" value={preRegistration.applicant_type} capitalize />
                                        <Field label="Name" value={preRegistration.applicant_name} />
                                        {preRegistration.applicant_type === "visitor" ? (
                                            <>
                                                <Field label="Email" value={preRegistration.email} />
                                                <Field label="Contact" value={preRegistration.contact_number} />
                                                <Field label="Address" value={preRegistration.address} />
                                                <Field label="Civil status" value={preRegistration.civil_status} capitalize />
                                                <Field label="Date of birth" value={preRegistration.dob} />
                                                <Field label="Sex" value={preRegistration.sex} capitalize />
                                                {preRegistration.beneficiary && (
                                                    <Field
                                                        label="Beneficiary"
                                                        value={`${preRegistration.beneficiary.name} · ${preRegistration.beneficiary.beneficiary_relationship}`}
                                                    />
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <Field label="Email" value={applicant?.email} />
                                                <Field label="Contact" value={applicant?.contact_number} />
                                                <Field label="Address" value={applicant?.address} />
                                            </>
                                        )}
                                    </div>
                                </Section>

                                <Section icon={Package} title="Package & terms">
                                    <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
                                        <Field label="Package" value={preRegistration.service_package?.name} />
                                        <div className="min-w-0">
                                            <p className="text-[11px] text-muted-foreground">Package price</p>
                                            {hasOneTimeDiscount ? (
                                                <div className="flex flex-col gap-1">
                                                    <p className="text-sm font-medium">
                                                        ₱{packagePrice.toLocaleString("en-PH", {
                                                            minimumFractionDigits: 2,
                                                            maximumFractionDigits: 2,
                                                        })}
                                                    </p>
                                                    <p className="text-[11px] text-muted-foreground line-through">
                                                        Original: ₱{Number(sp?.price).toLocaleString("en-PH", {
                                                            minimumFractionDigits: 2,
                                                            maximumFractionDigits: 2,
                                                        })}
                                                    </p>
                                                </div>
                                            ) : (
                                                <p className="text-sm font-medium">
                                                    {formatAmount(sp?.price)}
                                                </p>
                                            )}
                                        </div>
                                        <Field
                                            label="Payment frequency"
                                            value={
                                                preRegistration.payment_frequency === "monthly"
                                                    ? "Monthly"
                                                    : "One-time payment"
                                            }
                                        />
                                        <Field
                                            label="Payment terms"
                                            value={
                                                preRegistration.payment_frequency === "monthly"
                                                    ? `${preRegistration.installment_term ?? "—"} year(s)`
                                                    : "—"
                                            }
                                        />
                                    </div>
                                    <p className="mt-3 text-xs text-muted-foreground">
                                        {preRegistration.payment_frequency === "monthly"
                                            ? "One installment will be marked as paid on approval."
                                            : "The full package amount will be marked as paid on approval."}
                                    </p>
                                </Section>

                                <Section
                                    icon={Wallet}
                                    title="Initial payment"
                                    description={
                                        isPending
                                            ? "Choose how the initial payment was received."
                                            : "Payment recorded when this request was approved."
                                    }
                                >
                                    {isPending ? (
                                        <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
                                            <div className="grid gap-3 sm:grid-cols-2">
                                                <div className="space-y-1.5">
                                                    <Label htmlFor="review-payment-method" className="text-xs font-medium">
                                                        Payment method
                                                    </Label>
                                                    <Select
                                                        value={paymentMethod}
                                                        onValueChange={(value) => {
                                                            setPaymentMethod(value as ApprovalPaymentMethod)
                                                            setErrors([])
                                                            setInvalidFields([])
                                                        }}
                                                        disabled={busy}
                                                    >
                                                        <SelectTrigger id="review-payment-method">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {METHODS.map((method) => {
                                                                const Icon = PAYMENT_METHOD_ICONS[method]
                                                                return (
                                                                    <SelectItem key={method} value={method}>
                                                                        <span className="flex items-center gap-2">
                                                                            <Icon className="h-4 w-4 text-muted-foreground" />
                                                                            {PAYMENT_METHOD_LABELS[method]}
                                                                        </span>
                                                                    </SelectItem>
                                                                )
                                                            })}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                            </div>

                                            <PaymentMethodFields
                                                method={paymentMethod}
                                                value={paymentDetails}
                                                onChange={handleDetailChange}
                                                disabled={busy}
                                                invalidFields={invalidFields}
                                            />

                                            <div className="space-y-1.5">
                                                <Label htmlFor="review-payment-notes" className="text-xs font-medium">
                                                    Payment notes <span className="font-normal text-muted-foreground">(optional)</span>
                                                </Label>
                                                <Input
                                                    id="review-payment-notes"
                                                    value={paymentNotes}
                                                    onChange={(event) => setPaymentNotes(event.target.value)}
                                                    placeholder="e.g. Paid at frontdesk"
                                                    disabled={busy}
                                                />
                                            </div>
                                        </div>
                                    ) : payment ? (
                                        <div className="rounded-lg border bg-muted/30 p-4">
                                            <div className="flex flex-wrap items-center justify-between gap-3">
                                                <Badge variant="secondary" className="capitalize">
                                                    {PAYMENT_METHOD_LABELS[payment.payment_method ?? "cash"] ?? payment.payment_method}
                                                </Badge>
                                                <span className="text-lg font-semibold tabular-nums">
                                                    {formatAmount(payment.amount_paid)}
                                                </span>
                                            </div>
                                            <Separator className="my-3" />
                                            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                                                <Field label="Invoice" value={payment.inv_number} />
                                                <Field label="Paid at" value={payment.paid_at} />
                                                {paymentRows.map((row) => (
                                                    <Field key={row.label} label={row.label} value={row.value} />
                                                ))}
                                                {payment.notes && <Field label="Payment notes" value={payment.notes} />}
                                            </div>
                                        </div>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">No payment was recorded.</p>
                                    )}
                                </Section>

                                {isPending ? (
                                    <>
                                        <div className="space-y-3">
                                            {decision === "approve" && (
                                                <div className="space-y-1.5">
                                                    <Label htmlFor="review-remarks" className="text-xs font-medium">
                                                        Remarks <span className="font-normal text-muted-foreground">(optional)</span>
                                                    </Label>
                                                    <Textarea
                                                        id="review-remarks"
                                                        value={remarks}
                                                        onChange={(event) => setRemarks(event.target.value)}
                                                        placeholder="Notes for this approval"
                                                        rows={2}
                                                        disabled={busy}
                                                    />
                                                </div>
                                            )}
                                            {decision === "reject" && (
                                                <div className="space-y-1.5">
                                                    <Label htmlFor="review-rejection-reason" className="text-xs font-medium">
                                                        Rejection reason <span className="text-destructive">*</span>
                                                    </Label>
                                                    <Textarea
                                                        id="review-rejection-reason"
                                                        value={rejectionReason}
                                                        onChange={(event) => {
                                                            setRejectionReason(event.target.value)
                                                            setErrors([])
                                                        }}
                                                        placeholder="Explain why this request is being rejected"
                                                        rows={2}
                                                        disabled={busy}
                                                        aria-invalid={
                                                            errors.length > 0 && decision === "reject"
                                                        }
                                                    />
                                                </div>
                                            )}
                                        </div>


                                        {errors.length > 0 && (
                                            <Alert variant="destructive">
                                                <AlertCircle className="h-4 w-4" />
                                                <AlertDescription>
                                                    <ul className="list-inside list-disc space-y-0.5">
                                                        {errors.map((error) => (
                                                            <li key={error}>{error}</li>
                                                        ))}
                                                    </ul>
                                                </AlertDescription>
                                            </Alert>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        {preRegistration.status === "cancelled" && (
                                            <Section icon={Ban} title="Client cancellation">
                                                <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                                                    <Field
                                                        label="Cancelled at"
                                                        value={preRegistration.cancelled_at}
                                                    />
                                                    <Field
                                                        label="Reason"
                                                        value={preRegistration.cancellation_reason}
                                                    />
                                                </div>
                                            </Section>
                                        )}
                                        <Section icon={CalendarClock} title="Review outcome">
                                            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                                                <Field label="Reviewed at" value={preRegistration.reviewed_at} />
                                                <Field label="Remarks" value={preRegistration.remarks} />
                                                <Field
                                                    label="Rejection reason"
                                                    value={preRegistration.rejection_reason}
                                                />
                                            </div>
                                        </Section>
                                    </>
                                )}
                            </>
                        )}
                    </div>

                    <DialogFooter className="border-t bg-muted/20 px-6 py-4 mb-0">
                        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
                            Close
                        </Button>
                        {isPending && (
                            <>
                                <Button
                                    onClick={() => {
                                        setDecision("approve")
                                        setErrors([])
                                        requestConfirm()
                                    }}
                                    disabled={busy || loading}
                                >
                                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Approve request
                                </Button>
                                <Button
                                    variant="destructive"
                                    onClick={() => {
                                        setDecision("reject")
                                        if (!rejectionReason.trim()) {
                                            setErrors(["A rejection reason is required."])
                                            return
                                        }
                                        setErrors([])
                                        requestConfirm()
                                    }}
                                    disabled={busy || loading}
                                >
                                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Reject request
                                </Button>
                            </>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <AlertDialogContent className="max-w-md!">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2">
                            {decision === "reject" ? (
                                <XCircle className="h-5 w-5 text-destructive" />
                            ) : (
                                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                            )}
                            {decision === "reject" ? "Reject this request?" : "Approve this request?"}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {decision === "reject" ? (
                                <>
                                    <span className="font-medium">{preRegistration?.applicant_name}</span>{" "}
                                    will be notified of the rejection. This cannot be undone.
                                </>
                            ) : preRegistration?.applicant_type === "client" ? (
                                <>
                                    The package will be added to the client's account and the{" "}
                                    {PAYMENT_METHOD_LABELS[paymentMethod].toLowerCase()} initial payment
                                    will be recorded for{" "}
                                    <span className="font-medium">{preRegistration?.applicant_name}</span>.
                                </>
                            ) : (
                                <>
                                    A client record, package and the{" "}
                                    {PAYMENT_METHOD_LABELS[paymentMethod].toLowerCase()} initial payment
                                    will be created for{" "}
                                    <span className="font-medium">{preRegistration?.applicant_name}</span>.
                                </>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2">
                        <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={confirm}
                            disabled={busy}
                            className={cn(decision === "reject" && "bg-destructive text-destructive-foreground hover:bg-destructive/90")}
                        >
                            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {decision === "reject" ? "Yes, reject" : "Yes, approve"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}

function Section({
    icon: Icon,
    title,
    description,
    children,
}: {
    icon: LucideIcon
    title: string
    description?: string
    children: React.ReactNode
}) {
    return (
        <section className="rounded-xl border bg-card p-4">
            <div className="mb-3 flex items-start gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Icon className="h-3.5 w-3.5" />
                </span>
                <div>
                    <h3 className="text-sm font-semibold">{title}</h3>
                    {description && <p className="text-xs text-muted-foreground">{description}</p>}
                </div>
            </div>
            {children}
        </section>
    )
}

function Field({
    label,
    value,
    capitalize = false,
}: {
    label: string
    value?: string | number | null
    capitalize?: boolean
}) {
    return (
        <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">{label}</p>
            <p
                title={value ? String(value) : undefined}
                className={cn("truncate text-sm font-medium", capitalize && "capitalize")}
            >
                {value ? String(value) : "—"}
            </p>
        </div>
    )
}
