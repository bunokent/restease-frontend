import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import {
    AlertTriangle,
    FileText,
    Loader2,
    MapPin,
    User,
    UserPlus,
    X,
} from "lucide-react"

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
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

import ClientPicker from "@/components/case/create/ClientPicker"
import BodyRetrievalDeceasedFields, {
    type DeceasedField,
} from "@/components/body_retrieval/BodyRetrievalDeceasedFields"
import {
    checkDuplicate,
    createBodyRetrieval,
    fetchDrivers,
} from "@/services/bodyRetrieval.service"
import { fetchClients } from "@/services/plan.service"
import type {
    BodyRetrievalRecord,
    CreateBodyRetrievalRequest,
    DriverOption,
} from "@/types/bodyRetrieval.type"
import type { Client } from "@/types/plan.type"

interface Props {
    open: boolean
    onClose: () => void
    drivers?: DriverOption[]
    clients?: Client[]
    onSuccess?: (record: BodyRetrievalRecord) => void
}

const DEFAULTS: CreateBodyRetrievalRequest = {
    f_name: "",
    l_name: "",
    m_name: "",
    sex: "male",
    dob: "",
    place_of_death: "",
    civil_status: "single",
    religion: "",
    nationality: "",
    occupation: "",
    name_of_father: "",
    mother_maid_name: "",
    relationship: "",
    informant_name: "",
    phone_number: "",
    client_id: null,
    hospital_or_morgue: "",
    driver_id: null,
    retrieved_at: "",
    arrived_at: "",
    death_certificate: null,
    death_certificate_received: false,
    notes: "",
}

const CreateBodyRetrievalModal = ({
    open,
    onClose,
    drivers: driversProp = [],
    clients: clientsProp = [],
    onSuccess,
}: Props) => {
    const [form, setForm] = useState<CreateBodyRetrievalRequest>(DEFAULTS)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [submitting, setSubmitting] = useState(false)

    const [drivers, setDrivers] = useState<DriverOption[]>(driversProp)
    const [clients, setClients] = useState<Client[]>(clientsProp)
    const [loadingClients, setLoadingClients] = useState(false)

    const [fileName, setFileName] = useState<string | null>(null)
    const [duplicateWarning, setDuplicateWarning] = useState(false)

    /* ---------- Reset on open ---------- */
    useEffect(() => {
        if (open) {
            setForm(DEFAULTS)
            setErrors({})
            setFileName(null)
            setDuplicateWarning(false)
        }
    }, [open])

    /* ---------- Lazy-load options ---------- */
    useEffect(() => {
        if (!open) return
        let cancelled = false

        if (driversProp.length === 0) {
            fetchDrivers()
                .then((res) => {
                    if (!cancelled) setDrivers(res)
                })
                .catch(() => {
                    if (!cancelled) toast.error("Failed to load drivers")
                })
        }
        if (clientsProp.length === 0) {
            setLoadingClients(true)
            fetchClients("")
                .then((res: unknown) => {
                    if (cancelled) return
                    const list = Array.isArray(res)
                        ? (res as Client[])
                        : ((res as { data?: Client[] })?.data ?? [])
                    setClients(list)
                })
                .catch(() => {
                    if (!cancelled) toast.error("Failed to load clients")
                })
                .finally(() => {
                    if (!cancelled) setLoadingClients(false)
                })
        }
        return () => {
            cancelled = true
        }
    }, [open, driversProp.length, clientsProp.length])

    /* ---------- Field helpers ---------- */
    const setField = (key: keyof CreateBodyRetrievalRequest, value: string) => {
        setForm((prev) => ({ ...prev, [key]: value }))
        setDuplicateWarning(false)
        setErrors((prev) => {
            if (!prev[key]) return prev
            const next = { ...prev }
            delete next[key]
            return next
        })
    }

    const setDeceasedField = (key: DeceasedField, value: string) => {
        setField(key as keyof CreateBodyRetrievalRequest, value)
    }

    const clearError = (key: string) =>
        setErrors((prev) => {
            if (!prev[key]) return prev
            const next = { ...prev }
            delete next[key]
            return next
        })

    /* ---------- Validation ---------- */
    const validate = (): boolean => {
        const next: Record<string, string> = {}
        if (!form.f_name.trim()) next.f_name = "First name is required"
        if (!form.l_name.trim()) next.l_name = "Last name is required"
        if (!form.sex) next.sex = "Sex is required"
        if (!form.hospital_or_morgue?.trim())
            next.hospital_or_morgue = "Hospital or morgue is required"
        if (!form.driver_id) next.driver_id = "Please assign a driver"
        if (!form.retrieved_at)
            next.retrieved_at = "Retrieval date and time is required"
        if (!form.arrived_at)
            next.arrived_at = "Arrival date and time is required"
        setErrors(next)
        return Object.keys(next).length === 0
    }

    /* ---------- Submit ---------- */
    const handleSubmit = async (e?: React.FormEvent) => {
        e?.preventDefault()
        if (!validate()) return

        setSubmitting(true)
        try {
            // Soft duplicate probe — warn once, then allow on confirm.
            if (!duplicateWarning) {
                const dupe = await checkDuplicate({
                    f_name: form.f_name,
                    l_name: form.l_name,
                    arrived_at: form.arrived_at || null,
                })
                if (dupe.duplicate) {
                    setDuplicateWarning(true)
                    toast.warning(
                        "A similar retrieval record already exists. Review and submit again to proceed.",
                    )
                    setSubmitting(false)
                    return
                }
            }

            const result = await createBodyRetrieval(form)
            toast.success(result.message || "Body retrieval recorded")
            onSuccess?.(result.data)
            onClose()
        } catch (error) {
            const axiosError = error as AxiosError<{
                message?: string
                errors?: Record<string, string[]>
            }>
            const backendErrors = axiosError.response?.data?.errors
            if (backendErrors) {
                const flat: Record<string, string> = {}
                for (const [key, msgs] of Object.entries(backendErrors)) {
                    flat[key] = msgs[0] ?? "Invalid value"
                }
                setErrors(flat)
                toast.error(Object.values(flat)[0] ?? "Validation failed")
            } else {
                toast.error(
                    axiosError.response?.data?.message ??
                        "Failed to record body retrieval",
                )
            }
        } finally {
            setSubmitting(false)
        }
    }

    const selectedDriver = useMemo(
        () => drivers.find((d) => d.id === form.driver_id),
        [drivers, form.driver_id],
    )

    /* ============================================================
     * RENDER
     * ============================================================ */

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-w-4xl! max-h-[92vh] flex flex-col overflow-hidden p-0">
                <DialogHeader className="border-b px-6 py-4">
                    <DialogTitle className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-primary" />
                        Record Body Retrieval
                    </DialogTitle>
                    <DialogDescription>
                        Log the arrival of the deceased and their profile. This
                        does not create a funeral case or require a service
                        package.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
                        {/* ---------- Deceased Information ---------- */}
                        <section>
                            <div className="mb-3 flex items-center gap-2">
                                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                                    <User className="h-3.5 w-3.5 text-primary" />
                                </div>
                                <h3 className="text-sm font-semibold">
                                    Deceased Information
                                </h3>
                            </div>
                            <BodyRetrievalDeceasedFields
                                values={form}
                                onChange={setDeceasedField}
                                errors={errors}
                            />
                        </section>

                        <Separator />

                        {/* ---------- Retrieval Details ---------- */}
                        <section className="space-y-4">
                            <div className="flex items-center gap-2">
                                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                                    <MapPin className="h-3.5 w-3.5 text-primary" />
                                </div>
                                <h3 className="text-sm font-semibold">
                                    Retrieval Details
                                </h3>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>
                                        Hospital / Morgue
                                        <span className="ml-0.5 text-red-500">
                                            *
                                        </span>
                                    </Label>
                                    <Input
                                        placeholder="e.g. St. Luke's Medical Center"
                                        value={form.hospital_or_morgue ?? ""}
                                        onChange={(e) =>
                                            setField(
                                                "hospital_or_morgue",
                                                e.target.value,
                                            )
                                        }
                                    />
                                    {errors.hospital_or_morgue && (
                                        <p className="text-xs text-destructive">
                                            {errors.hospital_or_morgue}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label>
                                        Assigned Driver
                                        <span className="ml-0.5 text-red-500">
                                            *
                                        </span>
                                    </Label>
                                    <Select
                                        value={form.driver_id ?? ""}
                                        onValueChange={(v) =>
                                            v && setField("driver_id", v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a driver">
                                                {selectedDriver?.name ?? null}
                                            </SelectValue>
                                        </SelectTrigger>
                                        <SelectContent>
                                            {drivers.length === 0 ? (
                                                <div className="px-3 py-2 text-xs text-muted-foreground">
                                                    No drivers available
                                                </div>
                                            ) : (
                                                drivers.map((d) => (
                                                    <SelectItem
                                                        key={d.id}
                                                        value={d.id}
                                                    >
                                                        {d.name}
                                                    </SelectItem>
                                                ))
                                            )}
                                        </SelectContent>
                                    </Select>
                                    {errors.driver_id && (
                                        <p className="text-xs text-destructive">
                                            {errors.driver_id}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label>
                                        Retrieved At
                                        <span className="ml-0.5 text-red-500">
                                            *
                                        </span>
                                    </Label>
                                    <Input
                                        type="datetime-local"
                                        value={form.retrieved_at ?? ""}
                                        onChange={(e) =>
                                            setField(
                                                "retrieved_at",
                                                e.target.value,
                                            )
                                        }
                                    />
                                    {errors.retrieved_at && (
                                        <p className="text-xs text-destructive">
                                            {errors.retrieved_at}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label>
                                        Arrived At
                                        <span className="ml-0.5 text-red-500">
                                            *
                                        </span>
                                    </Label>
                                    <Input
                                        type="datetime-local"
                                        value={form.arrived_at ?? ""}
                                        onChange={(e) =>
                                            setField(
                                                "arrived_at",
                                                e.target.value,
                                            )
                                        }
                                    />
                                    {errors.arrived_at && (
                                        <p className="text-xs text-destructive">
                                            {errors.arrived_at}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </section>

                        <Separator />

                        {/* ---------- Death Certificate ---------- */}
                        <section className="space-y-3">
                            <div className="flex items-center gap-2">
                                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                                    <FileText className="h-3.5 w-3.5 text-primary" />
                                </div>
                                <h3 className="text-sm font-semibold">
                                    Death Certificate
                                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                                        (Optional)
                                    </span>
                                </h3>
                            </div>

                            <p className="text-xs text-muted-foreground">
                                If the certificate isn't available yet, leave
                                this blank and upload it later from the saved
                                record.
                            </p>

                            {fileName ? (
                                <div className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <FileText className="h-4 w-4 shrink-0 text-primary" />
                                        <span className="truncate text-sm">
                                            {fileName}
                                        </span>
                                    </div>
                                    <Button
                                        type="button"
                                        size="icon-sm"
                                        variant="ghost"
                                        onClick={() => {
                                            setFileName(null)
                                            setForm((prev) => ({
                                                ...prev,
                                                death_certificate: null,
                                            }))
                                        }}
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>
                            ) : (
                                <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed bg-muted/20 px-4 py-6 text-center transition-colors hover:bg-muted/40">
                                    <FileText className="h-5 w-5 text-muted-foreground" />
                                    <span className="text-sm font-medium">
                                        Upload death certificate
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        PDF, JPG or PNG — up to 2 MB
                                    </span>
                                    <input
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        className="hidden"
                                        onChange={(e) => {
                                            const file =
                                                e.target.files?.[0] ?? null
                                            e.target.value = ""
                                            if (!file) return
                                            if (file.size > 2 * 1024 * 1024) {
                                                setErrors((prev) => ({
                                                    ...prev,
                                                    death_certificate:
                                                        "The death certificate must not be larger than 2 MB.",
                                                }))
                                                return
                                            }
                                            clearError("death_certificate")
                                            setForm((prev) => ({
                                                ...prev,
                                                death_certificate: file,
                                            }))
                                            setFileName(file.name)
                                        }}
                                    />
                                </label>
                            )}
                            {errors.death_certificate && (
                                <p className="text-xs text-destructive">
                                    {errors.death_certificate}
                                </p>
                            )}

                            <label className="flex cursor-pointer items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-input"
                                    checked={
                                        form.death_certificate_received ?? false
                                    }
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            death_certificate_received:
                                                e.target.checked,
                                        }))
                                    }
                                />
                                Death certificate already received
                            </label>
                        </section>

                        <Separator />

                        {/* ---------- Link to Client ---------- */}
                        <section className="space-y-3">
                            <div className="flex items-center gap-2">
                                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                                    <UserPlus className="h-3.5 w-3.5 text-primary" />
                                </div>
                                <h3 className="text-sm font-semibold">
                                    Link to Existing Client
                                </h3>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Optional — skip this if the caller has no
                                record yet. You can link a client later.
                            </p>

                            {form.client_id && (
                                <div className="flex items-center justify-between rounded-lg border bg-card px-3 py-2">
                                    <span className="text-sm">
                                        {clients.find(
                                            (c) => c.id === form.client_id,
                                        )?.f_name ?? "Client"}{" "}
                                        {clients.find(
                                            (c) => c.id === form.client_id,
                                        )?.l_name ?? ""}
                                    </span>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => {
                                            setForm((prev) => ({
                                                ...prev,
                                                client_id: null,
                                            }))
                                            clearError("client_id")
                                        }}
                                    >
                                        Remove
                                    </Button>
                                </div>
                            )}

                            {!form.client_id && (
                                <ClientPicker
                                    lockedClientId={null}
                                    clients={clients}
                                    selectedClientId={null}
                                    onSelect={(id) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            client_id: id,
                                        }))
                                    }
                                    loading={loadingClients}
                                    error={errors.client_id}
                                    label="Search Client"
                                    required={false}
                                    placeholder="Search by name, phone, or email…"
                                />
                            )}
                        </section>

                        <Separator />

                        {/* ---------- Notes ---------- */}
                        <section className="space-y-2">
                            <Label>
                                Notes
                                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                                    (Optional)
                                </span>
                            </Label>
                            <Textarea
                                rows={3}
                                placeholder="Any additional remarks…"
                                value={form.notes ?? ""}
                                onChange={(e) =>
                                    setField("notes", e.target.value)
                                }
                            />
                        </section>

                        {duplicateWarning && (
                            <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                <span>
                                    A similar record was found. Click{" "}
                                    <strong>Record Anyway</strong> to save this
                                    retrieval.
                                </span>
                            </div>
                        )}
                    </div>

                    <DialogFooter className="border-t bg-background/95 px-6 py-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={submitting}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Saving…
                                </>
                            ) : duplicateWarning ? (
                                "Record Anyway"
                            ) : (
                                "Record Retrieval"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export default CreateBodyRetrievalModal
