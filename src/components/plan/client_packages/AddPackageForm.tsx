import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { Loader2, Plus, X, Package, Heart, AlertCircle } from "lucide-react"
import { addPackage, fetchServicePackages } from "@/services/plan.service"
import type { ServicePackage, AddPackageRequest } from "@/types/plan.type"
import { CasketPreview } from "@/components/plan/CasketPreview"

interface Props {
    clientId: string
    onSuccess?: () => void
    onCancel?: () => void
    embedded?: boolean
}

interface BeneficiaryInput {
    name: string
    beneficiary_birthdate: string
    beneficiary_relationship: string
}

type BackendErrors = Record<string, string[]>

const PAYMENT_MODE_LABELS: Record<string, string> = {
    monthly: "Monthly",
    one_time_payment: "One-time Payment",
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
    cash: "Cash",
    gcash: "GCash",
    credit_card: "Credit Card",
    bank_transfer: "Bank Transfer",
}

const labelize = (v: string) =>
    v.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

const todayISO = () => {
    const d = new Date()
    const tzOffset = d.getTimezoneOffset() * 60000
    return new Date(d.getTime() - tzOffset).toISOString().split("T")[0]
}

const EMPTY_BENEFICIARY: BeneficiaryInput = {
    name: "",
    beneficiary_birthdate: "",
    beneficiary_relationship: "",
}

const DEFAULT_FORM_DATA: AddPackageRequest = {
    service_package_id: 0,
    installment_term: null,
    payment_frequency: "monthly",
    initial_payment: {
        payment_method: "cash",
        reference_number: "",
        notes: "",
    },
    beneficiary: null,
}

/**
 * Single source of truth for control heights so Inputs and Selects always match.
 * `box-border` + `py-0` keeps the browser from adding intrinsic padding to
 * native controls (date/number inputs are the usual offenders).
 */
const FIELD_H = "h-10"
const FIELD_BASE = `${FIELD_H} w-full box-border text-sm leading-none`

/**
 * Renders the first backend validation error for a given dot-notated field name.
 * Lifted out of the component body so it is not recreated on every render.
 */
const FieldError = ({ name, backendErrors }: { name: string; backendErrors: BackendErrors }) => {
    const msg = backendErrors[name]?.[0]
    if (!msg) return null
    return (
        <p className="mt-1.5 flex items-start gap-1 text-xs text-red-600">
            <AlertCircle className="mt-px h-3 w-3 shrink-0" />
            {msg}
        </p>
    )
}

const AddPackageForm = ({ clientId, onSuccess, onCancel, embedded }: Props) => {
    const [loading, setLoading] = React.useState(false)
    const [showPaymentConfirm, setShowPaymentConfirm] = React.useState(false)
    const [servicePackages, setServicePackages] = React.useState<ServicePackage[]>([])
    const [loadingPackages, setLoadingPackages] = React.useState(false)
    const [selectedPackage, setSelectedPackage] = React.useState<ServicePackage | null>(null)
    const [backendErrors, setBackendErrors] = React.useState<BackendErrors>({})
    const [formData, setFormData] = React.useState<AddPackageRequest>(DEFAULT_FORM_DATA)

    // Whether the user has opted to add a beneficiary
    const [hasBeneficiary, setHasBeneficiary] = React.useState(false)

    React.useEffect(() => {
        fetchServicePackagesData()
    }, [])

    const fetchServicePackagesData = async () => {
        try {
            setLoadingPackages(true)
            const data = await fetchServicePackages()
            setServicePackages(data)
        } catch {
            toast.error("Failed to fetch service packages")
        } finally {
            setLoadingPackages(false)
        }
    }

    const clearFieldError = (field: string) => {
        setBackendErrors((prev) => {
            if (!prev[field]) return prev
            const next = { ...prev }
            delete next[field]
            return next
        })
    }

    const handleSelectChange = (name: string, value: string) => {
        clearFieldError(name)
        setFormData((prev) => {
            if (name === "service_package_id") {
                const packageId = value ? parseInt(value) : 0
                const selectedPkg = servicePackages.find((p) => p.id === packageId) || null
                setSelectedPackage(selectedPkg)

                if (selectedPkg && selectedPkg.available_payment_frequencies?.length > 0) {
                    const defaultFrequency = selectedPkg.available_payment_frequencies[0]
                    const installmentTerm =
                        defaultFrequency === "one_time_payment" ? null : prev.installment_term
                    return {
                        ...prev,
                        service_package_id: packageId,
                        payment_frequency: defaultFrequency,
                        installment_term: installmentTerm,
                    }
                }
                return { ...prev, service_package_id: packageId }
            }

            if (name === "payment_frequency") {
                const mode = value as AddPackageRequest["payment_frequency"]
                if (mode === "one_time_payment") {
                    return { ...prev, payment_frequency: mode, installment_term: null }
                }
                return { ...prev, payment_frequency: mode }
            }

            if (name === "installment_term") {
                return { ...prev, installment_term: value ? Number(value) : null }
            }

            return { ...prev, [name]: value }
        })
    }

    // ---- Single beneficiary handlers ----
    const handleBeneficiaryChange = (
        field: keyof BeneficiaryInput,
        value: string,
    ) => {
        clearFieldError(`beneficiary.${field}`)
        setFormData((prev) => {
            const current = prev.beneficiary ?? { ...EMPTY_BENEFICIARY }
            return {
                ...prev,
                beneficiary: { ...current, [field]: value },
            }
        })
    }

    const addBeneficiary = () => {
        setHasBeneficiary(true)
        setFormData((prev) => ({
            ...prev,
            beneficiary: prev.beneficiary ?? { ...EMPTY_BENEFICIARY },
        }))
    }

    const removeBeneficiary = () => {
        setHasBeneficiary(false)
        setFormData((prev) => ({ ...prev, beneficiary: null }))
        setBackendErrors((prev) => {
            const next: BackendErrors = {}
            Object.entries(prev).forEach(([k, v]) => {
                if (!k.startsWith("beneficiary")) next[k] = v
            })
            return next
        })
    }

    // ---- Initial payment handlers ----
    const handleInitialPaymentChange = (
        field: "payment_method" | "reference_number" | "notes",
        value: string,
    ) => {
        clearFieldError(`initial_payment.${field}`)
        setFormData((prev) => ({
            ...prev,
            initial_payment: {
                ...prev.initial_payment,
                ...(field === "payment_method"
                    ? {
                          payment_method:
                              value as AddPackageRequest["initial_payment"]["payment_method"],
                      }
                    : { [field]: value }),
            },
        }))
    }

    // Full amount for one-time plans, otherwise the first monthly installment.
    const initialPaymentAmount = React.useMemo(() => {
        // Coerce price to a finite number; guard against NaN/undefined so the
        // displayed initial payment never renders as "NaN".
        const price = Number(selectedPackage?.price) || 0
        if (formData.payment_frequency === "one_time_payment") {
            return Math.round(price * 100) / 100
        }
        const months = (formData.installment_term ?? 1) * 12
        return Math.round((price / Math.max(1, months)) * 100) / 100
    }, [selectedPackage, formData.payment_frequency, formData.installment_term])

    // Returns a map of field -> message[] so *all* problems surface at once.
    const buildClientErrors = (): BackendErrors => {
        const errors: BackendErrors = {}

        if (formData.service_package_id === 0) {
            errors.service_package_id = ["Please select a service package"]
        }

        if (
            formData.payment_frequency !== "one_time_payment" &&
            !formData.installment_term
        ) {
            errors.installment_term = ["Please select an installment term"]
        }

        if (!formData.initial_payment.payment_method) {
            errors["initial_payment.payment_method"] = ["Please select a payment method"]
        }

        // Beneficiary is optional — only validate if one was added
        const b = formData.beneficiary
        if (b) {
            const hasAny = b.name || b.beneficiary_birthdate || b.beneficiary_relationship
            if (hasAny) {
                if (!b.name) {
                    errors["beneficiary.name"] = ["Please enter the beneficiary's name"]
                }
                if (!b.beneficiary_birthdate) {
                    errors["beneficiary.beneficiary_birthdate"] = [
                        "Please enter the beneficiary's birthdate",
                    ]
                } else if (b.beneficiary_birthdate > todayISO()) {
                    errors["beneficiary.beneficiary_birthdate"] = [
                        "Beneficiary birthdate cannot be in the future",
                    ]
                }
                if (!b.beneficiary_relationship) {
                    errors["beneficiary.beneficiary_relationship"] = [
                        "Please enter the beneficiary's relationship",
                    ]
                }
            }
        }

        return errors
    }

    // Scroll to the first error field so the user notices it.
    const scrollToFirstError = (errors: BackendErrors) => {
        const firstKey = Object.keys(errors)[0]
        if (!firstKey) return
        const selector = firstKey.startsWith("beneficiary")
            ? "[data-beneficiary-section]"
            : `[name="${firstKey}"]`
        const el = document.querySelector<HTMLElement>(selector)
        el?.scrollIntoView({ behavior: "smooth", block: "center" })
        el?.focus?.()
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setBackendErrors({})

        const clientErrors = buildClientErrors()
        if (Object.keys(clientErrors).length > 0) {
            setBackendErrors(clientErrors)
            toast.error("Please fix the highlighted fields")
            scrollToFirstError(clientErrors)
            return
        }

        // Validation passed — show confirmation modal with the initial
        // payment amount before adding the package.
        setShowPaymentConfirm(true)
        return
    }

    const handleConfirmAddPackage = async () => {
        setShowPaymentConfirm(false)
        setLoading(true)
        try {
            const b = formData.beneficiary
            const cleanedBeneficiary =
                b && (b.name || b.beneficiary_birthdate || b.beneficiary_relationship)
                    ? b
                    : null

            const payload: AddPackageRequest = {
                ...formData,
                beneficiary: cleanedBeneficiary,
            }
            await addPackage(clientId, payload)
            toast.success("Package added successfully")
            onSuccess?.()
        } catch (error: any) {
            const response = error?.response?.data
            const status = error?.response?.status

            if (status === 422 && response?.errors) {
                setBackendErrors(response.errors)
                toast.error(response?.message || "Please fix the highlighted fields")
                scrollToFirstError(response.errors)
            } else {
                toast.error(
                    response?.message || error?.message || "Failed to add package",
                )
            }
        } finally {
            setLoading(false)
        }
    }

    const getAvailableFrequencies = () =>
        selectedPackage?.available_payment_frequencies || []

    /** Red highlight + matching focus ring when a field has an error. */
    const hasError = (name: string) => Boolean(backendErrors[name]?.length)

    const fieldClass = (name: string, extra = "") =>
        `${FIELD_BASE} ${hasError(name) ? "border-red-500 focus-visible:ring-red-500" : ""} ${extra}`

    const beneficiary = formData.beneficiary ?? EMPTY_BENEFICIARY

    return (
        <>
            <form onSubmit={handleSubmit} className={embedded ? "space-y-5" : "space-y-6"}>
            {/* Package Information */}
            <div className="space-y-4">
                <h4 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Package className="h-4 w-4" />
                    Package Information
                </h4>

                <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
                    {/* Service Package */}
                    <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs font-medium">
                            Service Package <span className="text-red-500">*</span>
                        </Label>
                        <Select
                            value={
                                formData.service_package_id
                                    ? formData.service_package_id.toString()
                                    : ""
                            }
                            onValueChange={(value) =>
                                handleSelectChange("service_package_id", value || "")
                            }
                        >
                            <SelectTrigger
                                aria-invalid={hasError("service_package_id")}
                                className={`h-10! ${fieldClass("service_package_id")}`}
                            >
                                <SelectValue placeholder="Select a service package">
                                    {selectedPackage
                                        ? `${selectedPackage.name} — ₱${selectedPackage.price.toLocaleString()}`
                                        : null}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {loadingPackages ? (
                                    <SelectItem value="loading" disabled>
                                        Loading packages...
                                    </SelectItem>
                                ) : (
                                    servicePackages.map((pkg) => (
                                        <SelectItem key={pkg.id} value={pkg.id.toString()}>
                                            {pkg.name} — ₱{pkg.price.toLocaleString()}
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                        {selectedPackage && (
                            <p className="text-xs leading-relaxed text-muted-foreground">
                                {selectedPackage.description}
                            </p>
                        )}
                        {selectedPackage?.casket && (
                            <CasketPreview casket={selectedPackage.casket} />
                        )}
                        <FieldError backendErrors={backendErrors} name="service_package_id" />
                    </div>

                    {/* Mode of Payment */}
                    <div className="space-y-1.5">
                        <Label className="text-xs font-medium">
                            Payment Frequency <span className="text-red-500">*</span>
                        </Label>
                        <Select
                            value={formData.payment_frequency}
                            onValueChange={(value) =>
                                handleSelectChange("payment_frequency", value || "")
                            }
                        >
                            <SelectTrigger
                                aria-invalid={hasError("payment_frequency")}
                                className={`h-10! ${fieldClass("payment_frequency")}`}
                            >
                                <SelectValue placeholder="Select payment frequency" />
                            </SelectTrigger>
                            <SelectContent>
                                {getAvailableFrequencies().length > 0 ? (
                                    getAvailableFrequencies().map((freq) => (
                                        <SelectItem key={freq} value={freq} className="uppercase">
                                            {PAYMENT_MODE_LABELS[freq] ?? labelize(freq).toUpperCase()}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <>
                                        <SelectItem value="monthly">MONTHLY</SelectItem>
                                        <SelectItem value="one_time_payment">
                                            ONE-TIME PAYMENT
                                        </SelectItem>
                                    </>
                                )}
                            </SelectContent>
                        </Select>
                        <FieldError backendErrors={backendErrors} name="payment_frequency" />
                    </div>

                    {/* Installment Term */}
                    {formData.payment_frequency !== "one_time_payment" && (
                        <div className="space-y-1.5">
                            <Label className="text-xs font-medium">
                                Installment Term <span className="text-red-500">*</span>
                            </Label>
                            <Select
                                value={
                                    formData.installment_term
                                        ? formData.installment_term.toString()
                                        : ""
                                }
                                onValueChange={(value) =>
                                    handleSelectChange("installment_term", value || "")
                                }
                            >
                                <SelectTrigger
                                    aria-invalid={hasError("installment_term")}
                                    className={`h-10! w-full ${fieldClass("installment_term")}`}
                                >
                                    <SelectValue placeholder="Select term" />
                                </SelectTrigger>
                                <SelectContent>
                                    {[1, 2, 3, 4, 5].map((year) => (
                                        <SelectItem key={year} value={year.toString()}>
                                            {year} {year === 1 ? "year" : "years"}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FieldError backendErrors={backendErrors} name="installment_term" />
                        </div>
                    )}

                    {/* Initial Payment — collected when the package is added */}
                    <div className="space-y-3 rounded-lg border bg-muted/30 p-4 sm:col-span-2">
                        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <Label className="text-xs font-medium">
                                    Initial Payment <span className="text-red-500">*</span>
                                </Label>
                                <p className="text-[11px] text-muted-foreground">
                                    {formData.payment_frequency === "one_time_payment"
                                        ? "Full payment is required upon adding the package."
                                        : "No downpayment — one month is required upon adding the package."}
                                    {" "}Payment start date is set to today.
                                </p>
                            </div>
                            <p className="shrink-0 text-lg font-semibold tabular-nums">
                                ₱{initialPaymentAmount.toLocaleString(undefined, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="initial_payment_method" className="text-xs font-medium">
                                    Payment Method <span className="text-red-500">*</span>
                                </Label>
                                <Select
                                    value={formData.initial_payment.payment_method}
                                    onValueChange={(value) =>
                                        handleInitialPaymentChange("payment_method", value || "cash")
                                    }
                                >
                                    <SelectTrigger
                                        id="initial_payment_method"
                                        aria-invalid={hasError("initial_payment.payment_method")}
                                        className={`h-10! ${fieldClass("initial_payment.payment_method")}`}
                                    >
                                        <SelectValue placeholder="Select payment method" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                                            <SelectItem key={value} value={value}>
                                                {label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FieldError backendErrors={backendErrors} name="initial_payment.payment_method" />
                            </div>

                            {formData.initial_payment.payment_method !== "cash" && (
                                <div className="space-y-1.5">
                                    <Label htmlFor="initial_reference_number" className="text-xs font-medium">
                                        Reference Number
                                    </Label>
                                    <Input
                                        id="initial_reference_number"
                                        value={formData.initial_payment.reference_number ?? ""}
                                        onChange={(e) =>
                                            handleInitialPaymentChange(
                                                "reference_number",
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Enter reference number"
                                        aria-invalid={hasError("initial_payment.reference_number")}
                                        className={fieldClass("initial_payment.reference_number")}
                                    />
                                    <FieldError backendErrors={backendErrors} name="initial_payment.reference_number" />
                                </div>
                            )}

                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="initial_payment_notes" className="text-xs font-medium">
                                    Notes{" "}
                                    <span className="font-normal text-muted-foreground">
                                        (optional)
                                    </span>
                                </Label>
                                <Input
                                    id="initial_payment_notes"
                                    value={formData.initial_payment.notes ?? ""}
                                    onChange={(e) =>
                                        handleInitialPaymentChange("notes", e.target.value)
                                    }
                                    placeholder="Add any payment notes"
                                    aria-invalid={hasError("initial_payment.notes")}
                                    className={fieldClass("initial_payment.notes")}
                                />
                                <FieldError backendErrors={backendErrors} name="initial_payment.notes" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Beneficiary (optional, single) */}
            <div className="space-y-4 border-t pt-5" data-beneficiary-section>
                <div className="flex items-center justify-between">
                    <h4 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                        <Heart className="h-4 w-4" />
                        Beneficiary{" "}
                        <span className="text-xs font-normal text-muted-foreground">
                            (optional)
                        </span>
                    </h4>
                    {!hasBeneficiary && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={addBeneficiary}
                            className="h-8 gap-1"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Add
                        </Button>
                    )}
                </div>

                {!hasBeneficiary ? (
                    <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                        No beneficiary added yet. You can add one now or later.
                    </p>
                ) : (
                    <div className="relative rounded-lg border p-4 pt-5">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-2 top-2 h-7 w-7 text-muted-foreground hover:text-foreground"
                            onClick={removeBeneficiary}
                            aria-label="Remove beneficiary"
                        >
                            <X className="h-3.5 w-3.5" />
                        </Button>
                        <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label className="text-xs">
                                    Name <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    value={beneficiary.name}
                                    onChange={(e) =>
                                        handleBeneficiaryChange("name", e.target.value)
                                    }
                                    placeholder="e.g., Dela Cruz, Juan, Santos"
                                    aria-invalid={hasError("beneficiary.name")}
                                    className={fieldClass("beneficiary.name", "h-9")}
                                />
                                <p className="text-[10px] text-muted-foreground">
                                    Format:{" "}
                                    <span className="font-medium">
                                        Lastname, Firstname, Middlename
                                    </span>
                                </p>
                                <FieldError backendErrors={backendErrors} name="beneficiary.name" />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs">
                                    Birthdate <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    type="date"
                                    max={todayISO()}
                                    value={beneficiary.beneficiary_birthdate}
                                    onChange={(e) =>
                                        handleBeneficiaryChange(
                                            "beneficiary_birthdate",
                                            e.target.value,
                                        )
                                    }
                                    aria-invalid={hasError(
                                        "beneficiary.beneficiary_birthdate",
                                    )}
                                    className={fieldClass(
                                        "beneficiary.beneficiary_birthdate",
                                        "h-9 [&::-webkit-calendar-picker-indicator]:cursor-pointer",
                                    )}
                                />
                                <FieldError backendErrors={backendErrors} name="beneficiary.beneficiary_birthdate" />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <Label className="text-xs">
                                    Relationship <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    value={beneficiary.beneficiary_relationship}
                                    onChange={(e) =>
                                        handleBeneficiaryChange(
                                            "beneficiary_relationship",
                                            e.target.value,
                                        )
                                    }
                                    placeholder="e.g., Spouse, Child, Parent"
                                    aria-invalid={hasError(
                                        "beneficiary.beneficiary_relationship",
                                    )}
                                    className={fieldClass(
                                        "beneficiary.beneficiary_relationship",
                                        "h-9",
                                    )}
                                />
                                <FieldError backendErrors={backendErrors} name="beneficiary.beneficiary_relationship" />
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Actions */}
            <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
                {onCancel && (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onCancel}
                        disabled={loading}
                        className="h-10 w-full sm:w-auto"
                    >
                        Cancel
                    </Button>
                )}
                <Button
                    type="submit"
                    disabled={loading}
                    className="h-10 w-full sm:w-auto"
                >
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Add Package
                </Button>
            </div>
        </form>

        {/* Initial payment confirmation modal */}
        <AlertDialog open={showPaymentConfirm} onOpenChange={setShowPaymentConfirm}>
            <AlertDialogContent className="max-w-sm!">
                <AlertDialogHeader>
                    <AlertDialogTitle>Confirm Initial Payment</AlertDialogTitle>
                    <AlertDialogDescription>
                        You are about to add this package with an initial payment of{' '}
                        <span className="font-semibold tabular-nums">
                            ₱{initialPaymentAmount.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}
                        </span>{" "}
                        ({formData.payment_frequency === "one_time_payment"
                            ? "full payment"
                            : "one month — no downpayment"}). The payment start date
                        will be set to today.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2">
                    <AlertDialogCancel onClick={() => setShowPaymentConfirm(false)}>
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction onClick={handleConfirmAddPackage}>
                        Confirm Add Package
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </>
)
}

export default AddPackageForm