import * as React from "react"
import { toast } from "sonner"
import type { AxiosError } from "axios"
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
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Loader2, Save, UserRound } from "lucide-react"
import type {
    CivilStatus,
    DeceasedProfile,
    FuneralCase,
    Sex,
    UpdateDeceasedProfilePayload,
} from "@/types/case.type"
import { updateDeceasedProfile } from "@/services/case.service"
import { updateInternment } from "@/services/case.service"
import { extractApiError } from "@/lib/apiError"
import { formatPersonName } from "@/lib/name_formatter"

/**
 * Admin-only editor for a case's deceased profile (including the informant
 * block, which lives on the same `deceased_profiles` row), opened from the
 * wake schedule detail view and from the "Edit Deceased Details" action on
 * the cases list.
 */

const SEX_LABELS: Record<string, string> = {
    male: "Male",
    female: "Female",
}

const CIVIL_STATUS_LABELS: Record<string, string> = {
    single: "Single",
    married: "Married",
    widow: "Widow",
    separated: "Separated",
}

const INTERMENT_TYPE_LABELS: Record<string, string> = {
    burial: "Burial",
    cremation: "Cremation",
}

const trimmedOrNull = (value: string): string | null =>
    value.trim() ? value.trim() : null

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    funeralCase: FuneralCase
    profile: DeceasedProfile | undefined
    onSaved: (updated: FuneralCase) => void
}

const EditDeceasedProfileDialog = ({
    open,
    onOpenChange,
    funeralCase,
    profile,
    onSaved,
}: Props) => {
    const [values, setValues] = React.useState<UpdateDeceasedProfilePayload>({
        f_name: "",
        l_name: "",
        sex: "female",
        dob: "",
    })

    const [fieldErrors, setFieldErrors] = React.useState<
        Record<string, string>
    >({})
    const [error, setError] = React.useState<string | null>(null)
    const [submitting, setSubmitting] = React.useState(false)

    /* Keeps the native date picker from offering future dates,
       matching the "must be before today" validation. */
    const now = new Date()
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`

    /* Prefill from the profile every time the dialog opens. */
    React.useEffect(() => {
        if (!open) return
        setValues({
            f_name: profile?.f_name ?? "",
            l_name: profile?.l_name ?? "",
            m_name: profile?.m_name ?? "",
            sex: (profile?.sex ?? "female") as Sex,
            dob: profile?.dob?.slice(0, 10) ?? "",
            place_of_death: profile?.place_of_death ?? "",
            civil_status: (profile?.civil_status ?? null) as CivilStatus | null,
            religion: profile?.religion ?? "",
            nationality: profile?.nationality ?? "",
            occupation: profile?.occupation ?? "",
            name_of_father: profile?.name_of_father ?? "",
            mother_maid_name: profile?.mother_maid_name ?? "",
            informant_name: profile?.informant_name ?? "",
            relationship: profile?.relationship ?? "",
            phone_number: profile?.phone_number ?? "",
            interment_type: funeralCase.interment_type ?? null,
        })
        setFieldErrors({})
        setError(null)
        setSubmitting(false)
    }, [open, profile])

    const set = <K extends keyof UpdateDeceasedProfilePayload>(
        key: K,
        value: UpdateDeceasedProfilePayload[K]
    ) => {
        setValues((prev) => ({ ...prev, [key]: value }))
        setFieldErrors((prev) => {
            if (!prev[key]) return prev
            const next = { ...prev }
            delete next[key]
            return next
        })
    }

    const validate = (): Record<string, string> => {
        const errors: Record<string, string> = {}

        if (!values.f_name?.trim()) errors.f_name = "The first name is required."
        if (!values.l_name?.trim()) errors.l_name = "The last name is required."
        if (!values.sex) errors.sex = "The sex is required."

        if (!values.dob) {
            errors.dob = "The date of birth is required."
        } else {
            const dob = new Date(values.dob)
            const today = new Date()
            today.setHours(0, 0, 0, 0)
            if (Number.isNaN(dob.getTime()) || dob >= today) {
                errors.dob = "The date of birth must be a date before today."
            }
        }

        return errors
    }

    const handleSubmit = async () => {
        if (submitting) return

        const clientErrors = validate()
        if (Object.keys(clientErrors).length > 0) {
            setFieldErrors(clientErrors)
            toast.error(Object.values(clientErrors)[0] ?? "Check the form.")
            return
        }

        setFieldErrors({})
        setError(null)

        const payload: UpdateDeceasedProfilePayload = {
            f_name: values.f_name?.trim() ?? "",
            l_name: values.l_name?.trim() ?? "",
            m_name: trimmedOrNull(values.m_name ?? ""),
            sex: values.sex,
            dob: values.dob ?? "",
            place_of_death: trimmedOrNull(values.place_of_death ?? ""),
            civil_status: values.civil_status || null,
            religion: trimmedOrNull(values.religion ?? ""),
            nationality: trimmedOrNull(values.nationality ?? ""),
            occupation: trimmedOrNull(values.occupation ?? ""),
            name_of_father: trimmedOrNull(values.name_of_father ?? ""),
            mother_maid_name: trimmedOrNull(values.mother_maid_name ?? ""),
            informant_name: trimmedOrNull(values.informant_name ?? ""),
            relationship: trimmedOrNull(values.relationship ?? ""),
            phone_number: trimmedOrNull(values.phone_number ?? ""),
        }

        try {
            setSubmitting(true)
            const updated = await updateDeceasedProfile(
                funeralCase.id,
                payload
            )

            // Also persist interment_type on the funeral_cases row.
            if (values.interment_type) {
                await updateInternment(funeralCase.id, {
                    interment_type: values.interment_type,
                })
            }

            toast.success("Deceased profile updated.")
            onSaved(updated)
            onOpenChange(false)
        } catch (err) {
            const backendErrors = (
                err as AxiosError<{ errors?: Record<string, string[]> }>
            ).response?.data?.errors

            if (backendErrors) {
                const flat: Record<string, string> = {}
                for (const [key, messages] of Object.entries(backendErrors)) {
                    flat[key] = messages[0] ?? "Invalid value"
                }
                setFieldErrors(flat)
                toast.error(Object.values(flat)[0] ?? "Validation failed")
            } else {
                const message = extractApiError(
                    err,
                    "Failed to update the deceased profile."
                )
                setError(message)
                toast.error(message)
            }
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => !submitting && onOpenChange(next)}
        >
            <DialogContent className="max-w-2xl! gap-0 overflow-hidden p-0">
                <DialogHeader className="space-y-3 border-b bg-muted/30 px-6 py-5">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <UserRound className="h-5 w-5" />
                        </div>

                        <div className="space-y-1">
                            <DialogTitle className="text-base font-semibold">
                                Edit Deceased Profile
                            </DialogTitle>
                            <DialogDescription className="text-sm leading-relaxed">
                                Update the record for{" "}
                                <span className="font-medium text-foreground">
                                    {profile
                                        ? formatPersonName(profile) || "this deceased"
                                        : "this deceased"}
                                </span>{" "}
                                on case{" "}
                                <span className="font-medium text-foreground">
                                    {funeralCase.case_number}
                                </span>
                                .
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="max-h-[70vh] space-y-6 overflow-y-auto px-6 py-5">
                    {/* ---------- Profile ---------- */}
                    <section className="space-y-4 border-t pt-5 first:border-t-0 first:pt-0">
                        <h3 className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                            Profile
                        </h3>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                            <TextField
                                id="dp-f-name"
                                label="First Name"
                                required
                                placeholder="e.g. Juan"
                                maxLength={255}
                                autoComplete="given-name"
                                value={values.f_name ?? ""}
                                error={fieldErrors.f_name}
                                disabled={submitting}
                                onChange={(next) => set("f_name", next)}
                            />
                            <TextField
                                id="dp-l-name"
                                label="Last Name"
                                required
                                placeholder="e.g. Dela Cruz"
                                maxLength={255}
                                autoComplete="family-name"
                                value={values.l_name ?? ""}
                                error={fieldErrors.l_name}
                                disabled={submitting}
                                onChange={(next) => set("l_name", next)}
                            />
                            <TextField
                                id="dp-m-name"
                                label="Middle Name"
                                optional
                                placeholder="e.g. Santos"
                                maxLength={255}
                                autoComplete="additional-name"
                                value={values.m_name ?? ""}
                                error={fieldErrors.m_name}
                                disabled={submitting}
                                onChange={(next) => set("m_name", next)}
                            />

                            <SelectField
                                id="dp-sex"
                                label="Sex"
                                required
                                placeholder="Select sex"
                                value={values.sex}
                                labels={SEX_LABELS}
                                error={fieldErrors.sex}
                                disabled={submitting}
                                options={[
                                    { value: "male", label: "Male" },
                                    { value: "female", label: "Female" },
                                ]}
                                onChange={(next) => set("sex", next as Sex)}
                            />

                            <div className="space-y-2">
                                <Label htmlFor="dp-dob">
                                    Date of Birth
                                    <span className="ml-0.5 text-red-500">
                                        *
                                    </span>
                                </Label>
                                <Input
                                    id="dp-dob"
                                    type="date"
                                    max={todayIso}
                                    value={values.dob ?? ""}
                                    disabled={submitting}
                                    aria-invalid={
                                        fieldErrors.dob ? true : undefined
                                    }
                                    aria-describedby={
                                        fieldErrors.dob ? "dp-dob-error" : undefined
                                    }
                                    onChange={(event) =>
                                        set("dob", event.target.value)
                                    }
                                />
                                {fieldErrors.dob && (
                                    <p
                                        id="dp-dob-error"
                                        className="text-xs text-destructive"
                                    >
                                        {fieldErrors.dob}
                                    </p>
                                )}
                            </div>

                            <SelectField
                                id="dp-civil-status"
                                label="Civil Status"
                                optional
                                placeholder="Select civil status"
                                value={values.civil_status ?? ""}
                                labels={CIVIL_STATUS_LABELS}
                                error={fieldErrors.civil_status}
                                disabled={submitting}
                                options={[
                                    { value: "single", label: "Single" },
                                    { value: "married", label: "Married" },
                                    { value: "widow", label: "Widow" },
                                    { value: "separated", label: "Separated" },
                                ]}
                                onChange={(next) =>
                                    set("civil_status", (next || null) as CivilStatus | null)
                                }
                            />

                            <TextField
                                id="dp-place-of-death"
                                label="Place of Death"
                                optional
                                placeholder="e.g. Manila"
                                maxLength={255}
                                value={values.place_of_death ?? ""}
                                error={fieldErrors.place_of_death}
                                disabled={submitting}
                                onChange={(next) => set("place_of_death", next)}
                            />
                            <TextField
                                id="dp-religion"
                                label="Religion"
                                optional
                                placeholder="e.g. Roman Catholic"
                                maxLength={100}
                                value={values.religion ?? ""}
                                error={fieldErrors.religion}
                                disabled={submitting}
                                onChange={(next) => set("religion", next)}
                            />
                            <TextField
                                id="dp-nationality"
                                label="Nationality"
                                optional
                                placeholder="e.g. Filipino"
                                maxLength={100}
                                value={values.nationality ?? ""}
                                error={fieldErrors.nationality}
                                disabled={submitting}
                                onChange={(next) => set("nationality", next)}
                            />
                            <TextField
                                id="dp-occupation"
                                label="Occupation"
                                optional
                                placeholder="e.g. Engineer"
                                maxLength={255}
                                value={values.occupation ?? ""}
                                error={fieldErrors.occupation}
                                disabled={submitting}
                                onChange={(next) => set("occupation", next)}
                            />
                            <TextField
                                id="dp-father"
                                label="Father's Name"
                                optional
                                placeholder="e.g. Robert Dela Cruz"
                                maxLength={255}
                                value={values.name_of_father ?? ""}
                                error={fieldErrors.name_of_father}
                                disabled={submitting}
                                onChange={(next) => set("name_of_father", next)}
                            />
                            <TextField
                                id="dp-mother"
                                label="Mother's Maiden Name"
                                optional
                                placeholder="e.g. Maria Santos"
                                maxLength={255}
                                value={values.mother_maid_name ?? ""}
                                error={fieldErrors.mother_maid_name}
                                disabled={submitting}
                                onChange={(next) =>
                                    set("mother_maid_name", next)
                                }
                            />
                            <SelectField
                                id="dp-interment-type"
                                label="Interment Type"
                                optional
                                placeholder="Select interment type"
                                value={values.interment_type ?? ""}
                                labels={INTERMENT_TYPE_LABELS}
                                error={fieldErrors.interment_type}
                                disabled={submitting}
                                options={[
                                    { value: "burial", label: "Burial" },
                                    { value: "cremation", label: "Cremation" },
                                ]}
                                onChange={(next) =>
                                    set(
                                        "interment_type",
                                        (next || null) as
                                            | "burial"
                                            | "cremation"
                                            | null
                                    )
                                }
                            />
                        </div>
                    </section>

                    {error && (
                        <p className="text-sm text-destructive">{error}</p>
                    )}
                </div>

                <DialogFooter className="gap-2 border-t bg-muted/30 px-6 py-4 mb-[-1px]">
                    <Button
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        disabled={submitting}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => void handleSubmit()}
                        disabled={submitting}
                    >
                        {submitting ? (
                            <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Saving…
                            </>
                        ) : (
                            <>
                                <Save className="h-3.5 w-3.5" />
                                Save Changes
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

/* ============================================================
 * FIELD HELPERS
 * ============================================================ */

const FieldLabel = ({
    htmlFor,
    label,
    required,
    optional,
}: {
    htmlFor?: string
    label: string
    required?: boolean
    optional?: boolean
}) => (
    <Label htmlFor={htmlFor}>
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
        {optional && !required && (
            <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                (Optional)
            </span>
        )}
    </Label>
)

const TextField = ({
    id,
    label,
    required,
    optional,
    type = "text",
    value,
    error,
    disabled,
    placeholder,
    maxLength,
    autoComplete,
    onChange,
}: {
    id: string
    label: string
    required?: boolean
    optional?: boolean
    type?: string
    value: string
    error?: string
    disabled?: boolean
    placeholder?: string
    maxLength?: number
    autoComplete?: string
    onChange: (value: string) => void
}) => (
    <div className="space-y-2">
        <FieldLabel
            htmlFor={id}
            label={label}
            required={required}
            optional={optional}
        />
        <Input
            id={id}
            type={type}
            placeholder={placeholder}
            value={value}
            disabled={disabled}
            maxLength={maxLength}
            autoComplete={autoComplete}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(event) => onChange(event.target.value)}
        />
        {error && (
            <p id={`${id}-error`} className="text-xs text-destructive">
                {error}
            </p>
        )}
    </div>
)

const SelectField = ({
    id,
    label,
    required,
    optional,
    value,
    options,
    labels,
    error,
    disabled,
    placeholder,
    onChange,
}: {
    id: string
    label: string
    required?: boolean
    optional?: boolean
    value: string
    options: { value: string; label: string }[]
    labels: Record<string, string>
    error?: string
    disabled?: boolean
    placeholder?: string
    onChange: (value: string) => void
}) => (
    <div className="space-y-2">
        <FieldLabel
            htmlFor={id}
            label={label}
            required={required}
            optional={optional}
        />
        <Select
            value={value}
            onValueChange={(next) => onChange(next ?? "")}
            disabled={disabled}
        >
            <SelectTrigger
                id={id}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
            >
                <SelectValue placeholder={placeholder ?? `Select ${label.toLowerCase()}`}>
                    {labels[value] ?? null}
                </SelectValue>
            </SelectTrigger>
            <SelectContent>
                {options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
        {error && (
            <p id={`${id}-error`} className="text-xs text-destructive">
                {error}
            </p>
        )}
    </div>
)

export default EditDeceasedProfileDialog
