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
import ServicePackagePicker from "./ServicePackagePicker"

interface Props {
    packages: ServicePackage[]
    initialPackageId?: string
}

const FALLBACK_FREQUENCIES: PaymentFrequency[] = ["monthly", "one_time_payment"]

const frequenciesFor = (servicePackage: ServicePackage | null): PaymentFrequency[] =>
    servicePackage?.available_payment_frequencies?.length
        ? servicePackage.available_payment_frequencies
        : FALLBACK_FREQUENCIES

export default function ClientPreOrderForm({ packages, initialPackageId }: Props) {
    const initialPackage = packages.find((item) => String(item.id) === initialPackageId) ?? null
    const initialFrequencies = frequenciesFor(initialPackage)

    const [packageId, setPackageId] = useState<number | null>(initialPackage?.id ?? null)
    const [frequency, setFrequency] = useState<PaymentFrequency>(initialFrequencies[0])
    const [installmentTerm, setInstallmentTerm] = useState<number | null>(
        initialFrequencies[0] === "monthly" ? 1 : null
    )
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [submitted, setSubmitted] = useState(false)

    const selectedPackage = packages.find((item) => item.id === packageId) ?? null
    const frequencies = frequenciesFor(selectedPackage)

    const handlePackageChange = (nextPackageId: number) => {
        const nextFrequencies = frequenciesFor(
            packages.find((item) => item.id === nextPackageId) ?? null
        )
        const nextFrequency = nextFrequencies.includes(frequency)
            ? frequency
            : nextFrequencies[0]

        setPackageId(nextPackageId)
        setFrequency(nextFrequency)
        setInstallmentTerm(nextFrequency === "monthly" ? (installmentTerm ?? 1) : null)
        setError(null)
    }

    const handleFrequencyChange = (next: PaymentFrequency) => {
        setFrequency(next)
        setInstallmentTerm(next === "monthly" ? (installmentTerm ?? 1) : null)
        setError(null)
    }

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault()
        setError(null)

        if (!packageId) {
            setError("Please select a service package.")
            return
        }
        if (frequency === "monthly" && !installmentTerm) {
            setError("Please select your payment terms.")
            return
        }

        const payload: PreOrderRequest = {
            service_package_id: packageId,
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
                        Your request for <strong>{selectedPackage?.name}</strong> is now pending review.
                        Once approved, the package will be added to your account. No payment is due until
                        our staff contacts you.
                    </p>
                    <div className="mt-2 flex flex-wrap justify-center gap-2">
                        <Button render={<Link to="/client/pre-orders" />} variant="outline">
                            View my pre-orders
                        </Button>
                        <Button render={<Link to="/services" />} variant="ghost">
                            Browse other packages
                        </Button>
                    </div>
                </CardContent>
            </Card>
        )
    }

    const estimate =
        frequency === "one_time_payment"
            ? Number(selectedPackage?.price ?? 0)
            : Number(selectedPackage?.price ?? 0) / ((installmentTerm ?? 1) * 12)

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-lg">Pre-order this package</CardTitle>
                <CardDescription>
                    Choose a package and how you would like to pay. Your request will be reviewed by our
                    staff — no payment is collected online.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                    <ServicePackagePicker
                        packages={packages}
                        value={packageId}
                        onChange={handlePackageChange}
                        error={error && !packageId ? error : undefined}
                    />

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
                                ₱{Number(selectedPackage?.price ?? 0).toLocaleString()}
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
                    </div>

                    {error && packageId && (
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
