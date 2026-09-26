import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { Loader2, Plus, X, Package, Heart, AlertCircle, CalendarDays } from "lucide-react"
import { addPackage, fetchServicePackages } from "@/services/plan.service"
import type { ServicePackage, AddPackageRequest } from "@/types/plan.type"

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
    quarterly: "Quarterly",
    annually: "Annually",
    one_time_payment: "One-time Payment",
}

const labelize = (v: string) =>
    v.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

const todayISO = () => {
    const d = new Date()
    const tzOffset = d.getTimezoneOffset() * 60000
    return new Date(d.getTime() - tzOffset).toISOString().split("T")[0]
}

const DEFAULT_FORM_DATA: AddPackageRequest = {
    service_package_id: 0,
    quantity: 1,
    installment_term: null,
    payment_frequency: "monthly",
    payment_start_date: "",
    beneficiaries: [],
}

/**
 * Single source of truth for control heights so Inputs and Selects always match.
 * `box-border` + `py-0` keeps the browser from adding intrinsic padding to
 * native controls (date/number inputs are the usual offenders).
 */
const FIELD_H = "h-10"
const FIELD_BASE = `${FIELD_H} w-full box-border text-sm leading-none`

const AddPackageForm = ({ clientId, onSuccess, onCancel, embedded }: Props) => {
    const [loading, setLoading] = React.useState(false)
    const [servicePackages, setServicePackages] = React.useState<ServicePackage[]>([])
    const [loadingPackages, setLoadingPackages] = React.useState(false)
    const [selectedPackage, setSelectedPackage] = React.useState<ServicePackage | null>(null)
    const [backendErrors, setBackendErrors] = React.useState<BackendErrors>({})
    const [formData, setFormData] = React.useState<AddPackageRequest>(DEFAULT_FORM_DATA)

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

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target
        clearFieldError(name)
        setFormData((prev) => {
            if (type === "number") return { ...prev, [name]: value ? Number(value) : null }
            return { ...prev, [name]: value }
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

    const handleBeneficiaryChange = (
        index: number,
        field: keyof BeneficiaryInput,
        value: string,
    ) => {
        clearFieldError(`beneficiaries.${index}.${field}`)
        setFormData((prev) => {
            const updated = [...(prev.beneficiaries ?? [])]
            updated[index] = { ...updated[index], [field]: value }
            return { ...prev, beneficiaries: updated }
        })
    }

    const addBeneficiary = () => {
        setFormData((prev) => ({
            ...prev,
            beneficiaries: [
                ...(prev.beneficiaries ?? []),
                { name: "", beneficiary_birthdate: "", beneficiary_relationship: "" },
            ],
        }))
    }

    const removeBeneficiary = (index: number) => {
        setFormData((prev) => ({
            ...prev,
            beneficiaries: (prev.beneficiaries ?? []).filter((_, i) => i !== index),
        }))
        setBackendErrors((prev) => {
            const next: BackendErrors = {}
            Object.entries(prev).forEach(([k, v]) => {
                if (!k.startsWith("beneficiaries.")) next[k] = v
            })
            return next
        })
    }

    const handleStartNow = () => {
        clearFieldError("payment_start_date")
        setFormData((prev) => ({ ...prev, payment_start_date: todayISO() }))
    }

    // Returns a map of field -> message[] so *all* problems surface at once.
    const buildClientErrors = (): BackendErrors => {
        const errors: BackendErrors = {}

        if (formData.service_package_id === 0) {
            errors.service_package_id = ["Please select a service package"]
        }

        if (!formData.quantity || formData.quantity < 1) {
            errors.quantity = ["Quantity must be at least 1"]
        }

        if (!formData.payment_start_date) {
            errors.payment_start_date = ["Please select a payment start date"]
        } else if (formData.payment_start_date < todayISO()) {
            errors.payment_start_date = ["Payment start date cannot be in the past"]
        }

        if (
            formData.payment_frequency !== "one_time_payment" &&
            !formData.installment_term
        ) {
            errors.installment_term = ["Please select an installment term"]
        }

        ;(formData.beneficiaries ?? []).forEach((b, index) => {
            const hasAny = b.name || b.beneficiary_birthdate || b.beneficiary_relationship
            if (!hasAny) return

            if (!b.name) {
                errors[`beneficiaries.${index}.name`] = ["Please enter the beneficiary's name"]
            }
            if (!b.beneficiary_birthdate) {
                errors[`beneficiaries.${index}.beneficiary_birthdate`] = [
                    "Please enter the beneficiary's birthdate",
                ]
            } else if (b.beneficiary_birthdate > todayISO()) {
                errors[`beneficiaries.${index}.beneficiary_birthdate`] = [
                    "Beneficiary birthdate cannot be in the future",
                ]
            }
            if (!b.beneficiary_relationship) {
                errors[`beneficiaries.${index}.beneficiary_relationship`] = [
                    "Please enter the beneficiary's relationship",
                ]
            }
        })

        return errors
    }

    // Scroll to the first error field so the user notices it.
    const scrollToFirstError = (errors: BackendErrors) => {
        const firstKey = Object.keys(errors)[0]
        if (!firstKey) return
        // For beneficiaries.* fields there is no `name` attribute — scroll to the section instead.
        const selector = firstKey.startsWith("beneficiaries.")
            ? "[data-beneficiaries-section]"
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

        const cleanedBeneficiaries = (formData.beneficiaries ?? []).filter(
            (b) => b.name || b.beneficiary_birthdate || b.beneficiary_relationship,
        )

        const payload: AddPackageRequest = {
            ...formData,
            beneficiaries:
                cleanedBeneficiaries.length > 0 ? cleanedBeneficiaries : undefined,
        }

        try {
            setLoading(true)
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

    const FieldError = ({ name }: { name: string }) => {
        const msg = backendErrors[name]?.[0]
        if (!msg) return null
        return (
            <p className="mt-1.5 flex items-start gap-1 text-xs text-red-600">
                <AlertCircle className="mt-px h-3 w-3 shrink-0" />
                {msg}
            </p>
        )
    }

    return (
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
                        <FieldError name="service_package_id" />
                    </div>

                    {/* Quantity */}
                    <div className="space-y-1.5">
                        <Label htmlFor="quantity" className="text-xs font-medium">
                            Quantity <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="quantity"
                            name="quantity"
                            type="number"
                            min="1"
                            inputMode="numeric"
                            value={formData.quantity}
                            onChange={handleInputChange}
                            aria-invalid={hasError("quantity")}
                            className={fieldClass("quantity")}
                        />
                        <FieldError name="quantity" />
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
                                        <SelectItem value="quarterly">QUARTERLY</SelectItem>
                                        <SelectItem value="annually">ANNUALLY</SelectItem>
                                        <SelectItem value="one_time_payment">
                                            ONE-TIME PAYMENT
                                        </SelectItem>
                                    </>
                                )}
                            </SelectContent>
                        </Select>
                        <FieldError name="payment_frequency" />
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
                            <FieldError name="installment_term" />
                        </div>
                    )}

                    {/* Payment Start Date — input + "Start today" button side by side */}
                    <div className="space-y-1.5 sm:col-span-2">
                        <Label htmlFor="payment_start_date" className="text-xs font-medium">
                            Payment Start Date <span className="text-red-500">*</span>
                        </Label>
                        <div className="flex items-stretch gap-2">
                            <Input
                                id="payment_start_date"
                                name="payment_start_date"
                                type="date"
                                min={todayISO()}
                                value={formData.payment_start_date}
                                onChange={handleInputChange}
                                aria-invalid={hasError("payment_start_date")}
                                className={fieldClass(
                                    "payment_start_date",
                                    "flex-1 min-w-0",
                                )}
                            />
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleStartNow}
                                disabled={loading}
                                title="Set payment start date to today"
                                className={`${FIELD_H} shrink-0 gap-1.5 whitespace-nowrap px-3 text-xs font-medium`}
                            >
                                <CalendarDays className="h-3.5 w-3.5" />
                                Start today
                            </Button>
                        </div>
                        <FieldError name="payment_start_date" />
                    </div>
                </div>
            </div>

            {/* Beneficiaries (optional) */}
            <div className="space-y-4 border-t pt-5" data-beneficiaries-section>
                <div className="flex items-center justify-between">
                    <h4 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                        <Heart className="h-4 w-4" />
                        Beneficiaries{" "}
                        <span className="text-xs font-normal text-muted-foreground">
                            (optional)
                        </span>
                    </h4>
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
                </div>

                {(formData.beneficiaries ?? []).length === 0 && (
                    <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                        No beneficiaries added yet. You can add them now or later.
                    </p>
                )}

                <div className="space-y-3">
                    {(formData.beneficiaries ?? []).map((beneficiary, index) => (
                        <div key={index} className="relative rounded-lg border p-4 pt-5">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="absolute right-2 top-2 h-7 w-7 text-muted-foreground hover:text-foreground"
                                onClick={() => removeBeneficiary(index)}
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
                                            handleBeneficiaryChange(index, "name", e.target.value)
                                        }
                                        placeholder="Enter full name"
                                        aria-invalid={hasError(`beneficiaries.${index}.name`)}
                                        className={fieldClass(
                                            `beneficiaries.${index}.name`,
                                            "h-9",
                                        )}
                                    />
                                    <FieldError name={`beneficiaries.${index}.name`} />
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
                                                index,
                                                "beneficiary_birthdate",
                                                e.target.value,
                                            )
                                        }
                                        aria-invalid={hasError(
                                            `beneficiaries.${index}.beneficiary_birthdate`,
                                        )}
                                        className={fieldClass(
                                            `beneficiaries.${index}.beneficiary_birthdate`,
                                            "h-9 [&::-webkit-calendar-picker-indicator]:cursor-pointer",
                                        )}
                                    />
                                    <FieldError
                                        name={`beneficiaries.${index}.beneficiary_birthdate`}
                                    />
                                </div>

                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label className="text-xs">
                                        Relationship <span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        value={beneficiary.beneficiary_relationship}
                                        onChange={(e) =>
                                            handleBeneficiaryChange(
                                                index,
                                                "beneficiary_relationship",
                                                e.target.value,
                                            )
                                        }
                                        placeholder="e.g., Spouse, Child, Parent"
                                        aria-invalid={hasError(
                                            `beneficiaries.${index}.beneficiary_relationship`,
                                        )}
                                        className={fieldClass(
                                            `beneficiaries.${index}.beneficiary_relationship`,
                                            "h-9",
                                        )}
                                    />
                                    <FieldError
                                        name={`beneficiaries.${index}.beneficiary_relationship`}
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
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
    )
}

export default AddPackageForm