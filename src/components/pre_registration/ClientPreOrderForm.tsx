import { useState, type FormEvent } from "react"
import { CheckCircle2, Loader2, Send } from "lucide-react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { extractApiError } from "@/lib/apiError"
import { submitClientPreOrder } from "@/services/pre-registration.service"
import type { PaymentFrequency, PreOrderRequest } from "@/types/pre-registration.type"
import type { ServicePackage } from "@/types/plan.type"
import PreOrderTermsFields from "./PreOrderTermsFields"

interface Props {
    /** The package is fixed by the card the client clicked — no picker. */
    servicePackage: ServicePackage
}

const FALLBACK_FREQUENCIES: PaymentFrequency[] = ["monthly", "one_time_payment"]

// Strip ₱, commas, and spaces so values like "150,000.00" parse correctly
const parsePrice = (value: string | number | null | undefined): number => {
    if (value === null || value === undefined) return 0
    if (typeof value === "number") return value
    const cleaned = String(value).replace(/[₱,\s]/g, "")
    const num = parseFloat(cleaned)
    return isNaN(num) ? 0 : num
}

const round2 = (value: number) => Math.round(value * 100) / 100

const frequenciesFor = (servicePackage: ServicePackage): PaymentFrequency[] =>
    servicePackage.available_payment_frequencies?.length
        ? servicePackage.available_payment_frequencies
        : FALLBACK_FREQUENCIES

export default function ClientPreOrderForm({ servicePackage }: Props) {
    const frequencies = frequenciesFor(servicePackage)

    const [frequency, setFrequency] = useState<PaymentFrequency>(frequencies[0])
    const [installmentTerm, setInstallmentTerm] = useState<number | null>(
        frequencies[0] === "monthly" ? 1 : null
    )
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [submitted, setSubmitted] = useState(false)

    const oneTimeDiscount = parsePrice(servicePackage.one_time_payment_discount ?? 0)
    const hasOneTimeDiscount =
        !isNaN(oneTimeDiscount) &&
        oneTimeDiscount > 0 &&
        frequency === "one_time_payment" &&
        servicePackage.available_payment_frequencies?.includes("one_time_payment")
    const packagePrice = hasOneTimeDiscount
        ? round2(Number(servicePackage.price) * (1 - oneTimeDiscount / 100))
        : Number(servicePackage.price)

    const handleFrequencyChange = (next: PaymentFrequency) => {
        setFrequency(next)
        setInstallmentTerm(next === "monthly" ? (installmentTerm ?? 1) : null)
        setError(null)
    }

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault()
        setError(null)

        if (frequency === "monthly" && !installmentTerm) {
            setError("Please select your payment terms.")
            return
        }

        const payload: PreOrderRequest = {
            service_package_id: servicePackage.id,
            payment_frequency: frequency,
            installment_term: frequency === "monthly" ? installmentTerm : null,
        }

        setSubmitting(true)
        try {
            await submitClientPreOrder(payload)
            setSubmitted(true)
            toast.success("Pre-order submitted for review")
        } catch (err) {
            const message = extractApiError(err, "Failed to submit pre-order")
            setError(message)
            toast.error(message)
        } finally {
            setSubmitting(false)
        }
    }

    if (submitted) {
        return (
            <Card className="border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30">
                <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                    <CheckCircle2 className="h-12 w-12 text-emerald-600" />
                    <h2 className="text-xl font-semibold">Pre-order submitted</h2>
                    <p className="max-w-md text-sm text-muted-foreground">
                        Your request for <strong>{servicePackage.name}</strong> is now pending review.
                        Once approved, the package will be added to your account. No payment is due until
                        our staff contacts you.
                    </p>
                    <div className="mt-2 flex flex-wrap justify-center gap-2">
                        <Button render={<Link to="/client/pre-orders" />} variant="outline">
                            View my pre-orders
                        </Button>
                        <Button render={<Link to="/client/packages" />} variant="ghost">
                            Browse other packages
                        </Button>
                    </div>
                </CardContent>
            </Card>
        )
    }

    const estimate =
        frequency === "one_time_payment"
            ? packagePrice
            : packagePrice / ((installmentTerm ?? 1) * 12)

    return (
        <Card>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                    <div className="space-y-1.5">
                        <p className="text-sm font-medium">Service package</p>
                        <div className="rounded-lg border bg-muted/30 p-3">
                            <p className="font-medium text-card-foreground">
                                {servicePackage.name}
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-primary">
                                {hasOneTimeDiscount ? (
                                    <>
                                        <span className="line-through">
                                            ₱{Number(servicePackage.price).toLocaleString()}
                                        </span>{" "}
                                        <span className="ml-1 text-emerald-600 dark:text-emerald-400">
                                            ₱{packagePrice.toLocaleString()}
                                        </span>
                                    </>
                                ) : (
                                    <span>
                                        ₱{Number(servicePackage.price).toLocaleString()}
                                    </span>
                                )}
                            </p>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Staff will review your request before the package is activated.
                        </p>
                    </div>

                    <PreOrderTermsFields
                        frequencies={frequencies}
                        frequency={frequency}
                        installmentTerm={installmentTerm}
                        onFrequencyChange={handleFrequencyChange}
                        onTermChange={(term) => {
                            setInstallmentTerm(term)
                            setError(null)
                        }}
                    />

                    <div className="rounded-lg border bg-muted/30 p-4 text-sm">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Package price</span>
                            <span className="font-medium">
                                {hasOneTimeDiscount ? (
                                    <>
                                        <span className="line-through">
                                            ₱{Number(servicePackage.price).toLocaleString()}
                                        </span>{" "}
                                        <span className="ml-1 text-emerald-600 dark:text-emerald-400">
                                            ₱{packagePrice.toLocaleString()}
                                        </span>
                                    </>
                                ) : (
                                    <span>
                                        ₱{Number(servicePackage.price).toLocaleString()}
                                    </span>
                                )}
                            </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between">
                            <span className="text-muted-foreground">
                                {frequency === "monthly" ? "Estimated monthly" : "One-time payment"}
                            </span>
                            <span className="font-semibold">
                                ₱{estimate.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                            </span>
                        </div>
                        {hasOneTimeDiscount && (
                            <p className="mt-1 text-[10px] font-semibold uppercase text-amber-700 dark:text-amber-400">
                                One-Time Payment Special Discount
                            </p>
                        )}
                    </div>

                    {error && (
                        <p className="text-sm text-destructive" role="alert">
                            {error}
                        </p>
                    )}

                    <Button type="submit" className="w-full sm:w-auto" disabled={submitting}>
                        {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                        {submitting ? "Submitting..." : "Submit pre-order"}
                    </Button>
                </form>
            </CardContent>
        </Card>
    )
}
