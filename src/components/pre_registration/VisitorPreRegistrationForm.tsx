import { useState, type FormEvent } from "react"
import { CheckCircle2, Loader2, Send, UserPlus } from "lucide-react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    CONTACT_NUMBER_ERROR,
    CONTACT_NUMBER_HINT,
    isValidContactNumber,
    normalizeContactNumber,
} from "@/lib/contact"
import { extractApiError } from "@/lib/apiError"
import { submitVisitorPreRegistration } from "@/services/pre-registration.service"
import type {
    CreatePreRegistrationRequest,
    PaymentFrequency,
    PreRegistrationBeneficiary,
} from "@/types/pre-registration.type"
import type { ServicePackage } from "@/types/plan.type"
import PreOrderTermsFields from "./PreOrderTermsFields"
import ServicePackagePicker from "./ServicePackagePicker"

interface Props {
    packages: ServicePackage[]
    initialPackageId?: string
}

type BackendErrors = Record<string, string[]>

const EMPTY_BENEFICIARY: PreRegistrationBeneficiary = {
    name: "",
    beneficiary_birthdate: "",
    beneficiary_relationship: "",
}

const FALLBACK_FREQUENCIES: PaymentFrequency[] = ["monthly", "one_time_payment"]

const frequenciesFor = (servicePackage: ServicePackage | null): PaymentFrequency[] =>
    servicePackage?.available_payment_frequencies?.length
        ? servicePackage.available_payment_frequencies
        : FALLBACK_FREQUENCIES

const todayISO = () => {
    const date = new Date()
    const offset = date.getTimezoneOffset() * 60000
    return new Date(date.getTime() - offset).toISOString().split("T")[0]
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

const FieldError = ({ name, errors }: { name: string; errors: BackendErrors }) => {
    const message = errors[name]?.[0]
    if (!message) return null
    return (
        <p className="mt-1 text-xs text-destructive" role="alert">
            {message}
        </p>
    )
}

export default function VisitorPreRegistrationForm({ packages, initialPackageId }: Props) {
    const initialPackage = packages.find((item) => String(item.id) === initialPackageId) ?? null
    const initialFrequencies = frequenciesFor(initialPackage)

    const [form, setForm] = useState<CreatePreRegistrationRequest>({
        service_package_id: initialPackage?.id ?? 0,
        payment_frequency: initialFrequencies[0],
        installment_term: initialFrequencies[0] === "monthly" ? 1 : null,
        f_name: "",
        l_name: "",
        m_name: null,
        sex: "male",
        dob: "",
        address: "",
        contact_number: "",
        email: null,
        civil_status: "single",
        beneficiary: null,
    })
    const [hasBeneficiary, setHasBeneficiary] = useState(false)
    const [errors, setErrors] = useState<BackendErrors>({})
    const [submitting, setSubmitting] = useState(false)
    const [formError, setFormError] = useState<string | null>(null)
    const [submitted, setSubmitted] = useState(false)

    const selectedPackage = packages.find((item) => item.id === form.service_package_id) ?? null
    const frequencies = frequenciesFor(selectedPackage)

    const oneTimeDiscount = parsePrice(selectedPackage?.one_time_payment_discount ?? 0)
    const hasOneTimeDiscount =
      !isNaN(oneTimeDiscount) &&
      oneTimeDiscount > 0 &&
      form.payment_frequency === "one_time_payment" &&
      selectedPackage?.available_payment_frequencies?.includes("one_time_payment")
    const displayPrice = hasOneTimeDiscount
      ? round2(Number(selectedPackage?.price ?? 0) * (1 - oneTimeDiscount / 100))
      : Number(selectedPackage?.price ?? 0)

    const clearErrors = (keys: string[]) => {
        setErrors((previous) => {
            const next = { ...previous }
            keys.forEach((key) => delete next[key])
            return next
        })
    }

    const setField = <K extends keyof CreatePreRegistrationRequest>(
        key: K,
        value: CreatePreRegistrationRequest[K]
    ) => {
        setForm((previous) => ({ ...previous, [key]: value }))
        clearErrors([key])
    }

    const setBeneficiaryField = (key: keyof PreRegistrationBeneficiary, value: string) => {
        setForm((previous) => ({
            ...previous,
            beneficiary: {
                ...EMPTY_BENEFICIARY,
                ...(previous.beneficiary ?? {}),
                [key]: value,
            },
        }))
    }

    const handlePackageChange = (packageId: number) => {
        const nextFrequencies = frequenciesFor(
            packages.find((item) => item.id === packageId) ?? null
        )
        const nextFrequency = nextFrequencies.includes(form.payment_frequency)
            ? form.payment_frequency
            : nextFrequencies[0]

        setForm((previous) => ({
            ...previous,
            service_package_id: packageId,
            payment_frequency: nextFrequency,
            installment_term: nextFrequency === "monthly" ? (previous.installment_term ?? 1) : null,
        }))
        clearErrors(["service_package_id", "payment_frequency", "installment_term"])
    }

    const handleFrequencyChange = (frequency: PaymentFrequency) => {
        setField("payment_frequency", frequency)
        setField("installment_term", frequency === "monthly" ? (form.installment_term ?? 1) : null)
    }

    const validate = (): boolean => {
        const next: BackendErrors = {}
        if (!form.service_package_id) {
            next.service_package_id = ["Please select a service package."]
        }
        if (!form.f_name.trim()) next.f_name = ["First name is required."]
        if (!form.l_name.trim()) next.l_name = ["Last name is required."]
        if (!form.dob) next.dob = ["Date of birth is required."]
        if (!form.address.trim()) next.address = ["Address is required."]
        if (!form.contact_number.trim()) {
            next.contact_number = ["Contact number is required."]
        } else if (!isValidContactNumber(form.contact_number)) {
            next.contact_number = [CONTACT_NUMBER_ERROR]
        }
        if (form.payment_frequency === "monthly" && !form.installment_term) {
            next.installment_term = ["Please select payment terms."]
        }
        if (hasBeneficiary) {
            const beneficiary = form.beneficiary ?? EMPTY_BENEFICIARY
            if (!beneficiary.name.trim()) next["beneficiary.name"] = ["Beneficiary name is required."]
            if (!beneficiary.beneficiary_birthdate) {
                next["beneficiary.beneficiary_birthdate"] = ["Beneficiary birthdate is required."]
            }
            if (!beneficiary.beneficiary_relationship.trim()) {
                next["beneficiary.beneficiary_relationship"] = ["Relationship is required."]
            }
        }
        setErrors(next)
        return Object.keys(next).length === 0
    }

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault()
        setFormError(null)

        if (!validate()) {
            toast.error("Please complete the highlighted fields.")
            return
        }

        const beneficiary =
            hasBeneficiary && form.beneficiary?.name
                ? form.beneficiary
                : null

        setSubmitting(true)
        try {
            await submitVisitorPreRegistration({
                ...form,
                f_name: form.f_name.trim(),
                l_name: form.l_name.trim(),
                address: form.address.trim(),
                contact_number: normalizeContactNumber(form.contact_number),
                email: form.email?.trim() || null,
                beneficiary,
            })
            setSubmitted(true)
            toast.success("Pre-registration submitted for review")
        } catch (error) {
            const axiosError = error as {
                response?: { data?: { errors?: BackendErrors; message?: string } }
            }
            const backendErrors = axiosError.response?.data?.errors
            if (backendErrors) setErrors(backendErrors)
            const message = extractApiError(error, "Failed to submit pre-registration")
            setFormError(message)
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
                    <h2 className="text-xl font-semibold">Pre-registration submitted</h2>
                    <p className="max-w-lg text-sm text-muted-foreground">
                        Thank you. Our staff will review your details for <strong>{selectedPackage?.name}</strong>.
                        Once approved, your client record will be created and we will contact you about payment.
                        No payment is collected at this stage.
                    </p>
                    <div className="mt-2 flex flex-wrap justify-center gap-2">
                        <Button render={<Link to="/services" />} variant="outline">
                            Browse other packages
                        </Button>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <UserPlus className="h-5 w-5 text-primary" /> Your details
                    </CardTitle>
                    <CardDescription>
                        Please provide the same information required when registering as a client.
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="f_name">First name *</Label>
                        <Input
                            id="f_name"
                            value={form.f_name}
                            onChange={(event) => setField("f_name", event.target.value)}
                            placeholder="Juan"
                        />
                        <FieldError name="f_name" errors={errors} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="l_name">Last name *</Label>
                        <Input
                            id="l_name"
                            value={form.l_name}
                            onChange={(event) => setField("l_name", event.target.value)}
                            placeholder="Dela Cruz"
                        />
                        <FieldError name="l_name" errors={errors} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="m_name">Middle name</Label>
                        <Input
                            id="m_name"
                            value={form.m_name ?? ""}
                            onChange={(event) => setField("m_name", event.target.value || null)}
                            placeholder="Optional"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="sex">Sex *</Label>
                        <Select
                            value={form.sex}
                            onValueChange={(value) =>
                                setField("sex", value as "male" | "female")
                            }
                        >
                            <SelectTrigger id="sex">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="male">Male</SelectItem>
                                <SelectItem value="female">Female</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="dob">Date of birth *</Label>
                        <Input
                            id="dob"
                            type="date"
                            max={todayISO()}
                            value={form.dob}
                            onChange={(event) => setField("dob", event.target.value)}
                        />
                        <FieldError name="dob" errors={errors} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="civil_status">Civil status *</Label>
                        <Select
                            value={form.civil_status}
                            onValueChange={(value) =>
                                setField("civil_status", value as "single" | "married" | "widowed")
                            }
                        >
                            <SelectTrigger id="civil_status">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="single">Single</SelectItem>
                                <SelectItem value="married">Married</SelectItem>
                                <SelectItem value="widowed">Widowed</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                        <Label htmlFor="address">Address *</Label>
                        <Input
                            id="address"
                            value={form.address}
                            onChange={(event) => setField("address", event.target.value)}
                            placeholder="Street, city, province"
                        />
                        <FieldError name="address" errors={errors} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="contact_number">Contact number *</Label>
                        <Input
                            id="contact_number"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            maxLength={20}
                            aria-describedby="contact_number_hint"
                            value={form.contact_number}
                            onChange={(event) => setField("contact_number", event.target.value)}
                            placeholder="09171234567"
                        />
                        <p id="contact_number_hint" className="text-xs text-muted-foreground">
                            {CONTACT_NUMBER_HINT}
                        </p>
                        <FieldError name="contact_number" errors={errors} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="email">Email address</Label>
                        <Input
                            id="email"
                            type="email"
                            value={form.email ?? ""}
                            onChange={(event) => setField("email", event.target.value || null)}
                            placeholder="Used for your client portal account (optional)"
                        />
                        <FieldError name="email" errors={errors} />
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Package & payment terms</CardTitle>
                    <CardDescription>
                        Choose a package and how you would like to pay. No payment is collected now;
                        staff will contact you after approval.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <ServicePackagePicker
                        packages={packages}
                        value={form.service_package_id || null}
                        onChange={handlePackageChange}
                        error={errors.service_package_id?.[0]}
                    />
                    <PreOrderTermsFields
                        frequencies={frequencies}
                        frequency={form.payment_frequency}
                        installmentTerm={form.installment_term}
                        onFrequencyChange={handleFrequencyChange}
                        onTermChange={(term) => setField("installment_term", term)}
                    />
                    <FieldError name="installment_term" errors={errors} />
                    {selectedPackage && (
                        <div className="rounded-lg border bg-muted/30 p-4 text-sm">
                            <p className="text-muted-foreground">{selectedPackage.description}</p>
                            {hasOneTimeDiscount ? (
                                <>
                                    <p className="mt-1 text-xs text-muted-foreground line-through">
                                        ₱{Number(selectedPackage.price).toLocaleString()}
                                    </p>
                                    <p className="mt-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                                        One-Time Payment Price: ₱{displayPrice.toLocaleString()}
                                    </p>
                                    <p className="mt-0.5 text-[10px] font-semibold uppercase text-amber-700 dark:text-amber-400">
                                        One-Time Payment Special
                                    </p>
                                </>
                            ) : (
                                <p className="mt-1 font-semibold">
                                    ₱{displayPrice.toLocaleString()}
                                </p>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Beneficiary</CardTitle>
                    <CardDescription>Optional — you may add this later.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={hasBeneficiary}
                            onChange={(event) => {
                                setHasBeneficiary(event.target.checked)
                                if (!event.target.checked) setField("beneficiary", null)
                            }}
                            className="h-4 w-4 accent-primary"
                        />
                        I want to name a beneficiary now
                    </label>
                    {hasBeneficiary && (
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="beneficiary_name">Beneficiary name *</Label>
                                <Input
                                    id="beneficiary_name"
                                    value={form.beneficiary?.name ?? ""}
                                    onChange={(event) => setBeneficiaryField("name", event.target.value)}
                                />
                                <FieldError name="beneficiary.name" errors={errors} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="beneficiary_birthdate">Birthdate *</Label>
                                <Input
                                    id="beneficiary_birthdate"
                                    type="date"
                                    max={todayISO()}
                                    value={form.beneficiary?.beneficiary_birthdate ?? ""}
                                    onChange={(event) =>
                                        setBeneficiaryField("beneficiary_birthdate", event.target.value)
                                    }
                                />
                                <FieldError name="beneficiary.beneficiary_birthdate" errors={errors} />
                            </div>
                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="beneficiary_relationship">Relationship *</Label>
                                <Input
                                    id="beneficiary_relationship"
                                    value={form.beneficiary?.beneficiary_relationship ?? ""}
                                    onChange={(event) =>
                                        setBeneficiaryField("beneficiary_relationship", event.target.value)
                                    }
                                />
                                <FieldError name="beneficiary.beneficiary_relationship" errors={errors} />
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {formError && (
                <p className="text-sm text-destructive" role="alert">
                    {formError}
                </p>
            )}

            <div className="flex flex-wrap justify-end gap-2">
                <Button render={<Link to="/services" />} variant="ghost">
                    Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                    {submitting ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Send className="mr-2 h-4 w-4" />
                    )}
                    {submitting ? "Submitting..." : "Submit pre-registration"}
                </Button>
            </div>
        </form>
    )
}
