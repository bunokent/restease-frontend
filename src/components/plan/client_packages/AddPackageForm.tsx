// components/plan/AddPackageForm.tsx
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
import { Loader2, Plus, X, Package, Heart, AlertCircle } from "lucide-react"
import { addPackage, fetchServicePackages } from "@/services/plan.service"
import type { ServicePackage, AddPackageRequest } from "@/types/plan.type"

interface Props {
    clientId: number
    onSuccess?: () => void
    onCancel?: () => void
    /** When true, hides the outer padding/border so it can be embedded inline */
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
    one_time_payment: "One-Time Payment",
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
    mode_of_payment: "monthly",
    payment_start_date: "",
    beneficiaries: [
        { name: "", beneficiary_birthdate: "", beneficiary_relationship: "" },
    ],
}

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
                        mode_of_payment: defaultFrequency,
                        installment_term: installmentTerm,
                    }
                }
                return { ...prev, service_package_id: packageId }
            }

            if (name === "mode_of_payment") {
                const mode = value as AddPackageRequest["mode_of_payment"]
                if (mode === "one_time_payment") {
                    return { ...prev, mode_of_payment: mode, installment_term: null }
                }
                return { ...prev, mode_of_payment: mode }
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
            const updated = [...prev.beneficiaries]
            updated[index] = { ...updated[index], [field]: value }
            return { ...prev, beneficiaries: updated }
        })
    }

    const addBeneficiary = () => {
        setFormData((prev) => ({
            ...prev,
            beneficiaries: [
                ...prev.beneficiaries,
                { name: "", beneficiary_birthdate: "", beneficiary_relationship: "" },
            ],
        }))
    }

    const removeBeneficiary = (index: number) => {
        if (formData.beneficiaries.length <= 1) {
            toast.warning("At least one beneficiary is required")
            return
        }
        setFormData((prev) => ({
            ...prev,
            beneficiaries: prev.beneficiaries.filter((_, i) => i !== index),
        }))
        setBackendErrors((prev) => {
            const next: BackendErrors = {}
            Object.entries(prev).forEach(([k, v]) => {
                if (!k.startsWith("beneficiaries.")) next[k] = v
            })
            return next
        })
    }

    const runClientValidation = (): string | null => {
        if (formData.service_package_id === 0) return "Please select a service package"
        if (!formData.payment_start_date) return "Please select payment start date"
        if (formData.payment_start_date < todayISO()) {
            return "Payment start date cannot be in the past"
        }
        if (
            formData.mode_of_payment !== "one_time_payment" &&
            !formData.installment_term
        ) {
            return "Please select installment term"
        }
        for (const b of formData.beneficiaries) {
            if (!b.name || !b.beneficiary_birthdate || !b.beneficiary_relationship) {
                return "Please fill in all beneficiary fields"
            }
            if (b.beneficiary_birthdate > todayISO()) {
                return "Beneficiary birthdate cannot be in the future"
            }
        }
        return null
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setBackendErrors({})

        const clientError = runClientValidation()
        if (clientError) {
            toast.error(clientError)
            return
        }

        try {
            setLoading(true)
            await addPackage(clientId, formData)
            toast.success("Package added successfully")
            onSuccess?.()
        } catch (error: any) {
            const response = error?.response?.data
            const status = error?.response?.status

            if (status === 422 && response?.errors) {
                setBackendErrors(response.errors)
                toast.error(response?.message || "Please fix the highlighted fields")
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

    const FieldError = ({ name }: { name: string }) => {
        const msg = backendErrors[name]?.[0]
        if (!msg) return null
        return (
            <p className="mt-1 flex items-center gap-1 text-xs text-red-600">
                <AlertCircle className="h-3 w-3 shrink-0" />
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

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2 sm:col-span-2">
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
                            <SelectTrigger className="h-10 w-full">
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
                            <p className="mt-1 text-xs text-muted-foreground">
                                {selectedPackage.description}
                            </p>
                        )}
                        <FieldError name="service_package_id" />
                    </div>

                    <div className="space-y-2">
                        <Label className="text-xs font-medium">
                            Quantity <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            name="quantity"
                            type="number"
                            min="1"
                            value={formData.quantity}
                            onChange={handleInputChange}
                            className="h-10"
                        />
                        <FieldError name="quantity" />
                    </div>

                    <div className="space-y-2">
                        <Label className="text-xs font-medium">
                            Mode of Payment <span className="text-red-500">*</span>
                        </Label>
                        <Select
                            value={formData.mode_of_payment}
                            onValueChange={(value) =>
                                handleSelectChange("mode_of_payment", value || "")
                            }
                        >
                            <SelectTrigger className="h-10 w-full">
                                <SelectValue placeholder="Select payment mode" />
                            </SelectTrigger>
                            <SelectContent>
                                {getAvailableFrequencies().length > 0 ? (
                                    getAvailableFrequencies().map((freq) => (
                                        <SelectItem key={freq} value={freq}>
                                            {PAYMENT_MODE_LABELS[freq] ?? labelize(freq)}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <>
                                        <SelectItem value="monthly">Monthly</SelectItem>
                                        <SelectItem value="quarterly">Quarterly</SelectItem>
                                        <SelectItem value="annually">Annually</SelectItem>
                                        <SelectItem value="one_time_payment">
                                            One-Time Payment
                                        </SelectItem>
                                    </>
                                )}
                            </SelectContent>
                        </Select>
                        <FieldError name="mode_of_payment" />
                    </div>

                    {formData.mode_of_payment !== "one_time_payment" && (
                        <div className="space-y-2">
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
                                <SelectTrigger className="h-10 w-full">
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

                    <div className="space-y-2">
                        <Label className="text-xs font-medium">
                            Payment Start Date <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            name="payment_start_date"
                            type="date"
                            min={todayISO()}
                            value={formData.payment_start_date}
                            onChange={handleInputChange}
                            className="h-10"
                        />
                        <FieldError name="payment_start_date" />
                    </div>
                </div>
            </div>

            {/* Beneficiaries */}
            <div className="space-y-4 border-t pt-4">
                <div className="flex items-center justify-between">
                    <h4 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                        <Heart className="h-4 w-4" />
                        Beneficiaries <span className="text-red-500">*</span>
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

                <div className="space-y-3">
                    {formData.beneficiaries.map((beneficiary, index) => (
                        <div key={index} className="relative rounded-lg border p-4">
                            {formData.beneficiaries.length > 1 && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="absolute right-2 top-2 h-6 w-6"
                                    onClick={() => removeBeneficiary(index)}
                                    aria-label="Remove beneficiary"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </Button>
                            )}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                                        className="h-9"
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
                                        className="h-9"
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
                                        className="h-9"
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
                        className="w-full sm:w-auto"
                    >
                        Cancel
                    </Button>
                )}
                <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Add Package
                </Button>
            </div>
        </form>
    )
}

export default AddPackageForm