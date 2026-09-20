import * as React from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Package, User, Loader2 } from "lucide-react"
import { toast } from "sonner"
import type { AxiosError } from "axios"

import type {
    CreateFuneralCaseRequest,
    FuneralCase,
} from "@/types/case.type"
import type { Client } from "@/types/plan.type"
import { createFuneralCase } from "@/services/case.service"
import { fetchClients } from "@/services/plan.service"
import type { NewPackageValue } from "@/components/case/create/NewPackageForm"

import Header from "./Header"
import ClientPicker from "./ClientPicker"
import ClientPackagePicker from "./ClientPackagePicker"
import DeceasedProfileFields from "./DeceasedProfileFields"
import IntermentFields from "./IntermentFields"

/* ============================================================
 * PROPS
 * ============================================================ */

interface Props {
    open: boolean
    onClose: () => void
    clientId: number | null
    clients?: Client[]
    onSuccess?: (newCase: FuneralCase) => void
}

/* ============================================================
 * DEFAULTS + HELPERS
 * ============================================================ */

const DEFAULTS: CreateFuneralCaseRequest = {
    client_package_id: null,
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
    interment_type: "burial",
    interment_date: "",
    interment_time: "",
    interment_place: "",
}

const to12Hour = (value: string): string => {
    if (!value) return ""
    const [hStr, mStr] = value.split(":")
    const h = Number(hStr)
    if (isNaN(h)) return value
    const meridiem = h >= 12 ? "PM" : "AM"
    const h12 = h % 12 === 0 ? 12 : h % 12
    return `${String(h12).padStart(2, "0")}:${mStr} ${meridiem}`
}

/* ============================================================
 * MAIN
 * ============================================================ */

const CreateCaseModal = ({
    open,
    onClose,
    clientId,
    clients: clientsProp = [],
    onSuccess,
}: Props) => {
    const [submitting, setSubmitting] = React.useState(false)
    const [selectedClientId, setSelectedClientId] = React.useState<number | null>(clientId)
    const [form, setForm] = React.useState<CreateFuneralCaseRequest>(DEFAULTS)
    const [errors, setErrors] = React.useState<Record<string, string>>({})

    const [clients, setClients] = React.useState<Client[]>(clientsProp)
    const [loadingClients, setLoadingClients] = React.useState(false)

    const [showNewPackage, setShowNewPackage] = React.useState(false)
    const [newPackage, setNewPackage] = React.useState<NewPackageValue>({
        service_package_id: null,
        service_start_date: "",
    })

    const hasExistingPackage = Boolean(form.client_package_id)
    const hasNewPackage =
        showNewPackage &&
        Boolean(newPackage.service_package_id) &&
        Boolean(newPackage.service_start_date)
    const hasPackage = hasExistingPackage || hasNewPackage
    const hasClient = Boolean(selectedClientId)

    /* ---------- Reset on open ---------- */
    React.useEffect(() => {
        if (open) {
            setSelectedClientId(clientId)
            setForm(DEFAULTS)
            setErrors({})
            setShowNewPackage(false)
            setNewPackage({ service_package_id: null, service_start_date: "" })
        }
    }, [open, clientId])

    /* ---------- Lazy-fetch clients if picker is visible ---------- */
    React.useEffect(() => {
        if (!open || clientId || clientsProp.length) return
        let cancelled = false
        setLoadingClients(true)
        fetchClients()
            .then((res: any) => {
                if (cancelled) return
                setClients(Array.isArray(res) ? res : res.data ?? [])
            })
            .catch(() => {
                if (cancelled) return
                toast.error("Failed to load clients")
            })
            .finally(() => {
                if (!cancelled) setLoadingClients(false)
            })
        return () => {
            cancelled = true
        }
    }, [open, clientId, clientsProp.length])

    const activeClient = clients.find((c) => c.id === selectedClientId)
    const packages =
        activeClient?.packages?.filter((p) => p.status === "active") ?? []

    /* ---------- Clear package when client changes ---------- */
    React.useEffect(() => {
        setForm((prev) => ({ ...prev, client_package_id: null }))
        setShowNewPackage(false)
    }, [selectedClientId])

    /* ---------- Field updater ---------- */
    const setField = <K extends keyof CreateFuneralCaseRequest>(
        key: K,
        value: CreateFuneralCaseRequest[K],
    ) => {
        setForm((prev) => ({ ...prev, [key]: value }))
        setErrors((prev) => {
            if (!prev[key as string]) return prev
            const next = { ...prev }
            delete next[key as string]
            return next
        })
    }

    /* ---------- Validation ---------- */
    const validate = (): boolean => {
        const next: Record<string, string> = {}

        if (!selectedClientId) next.client = "Please select a client"

        if (!form.client_package_id && !showNewPackage) {
            next.client_package_id = "Select a package or create a new one"
        }
        if (showNewPackage) {
            if (!newPackage.service_package_id)
                next["new_package.service_package_id"] = "Service package is required"
            if (!newPackage.service_start_date)
                next["new_package.service_start_date"] = "Service start date is required"
        }

        if (!form.f_name.trim()) next.f_name = "First name is required"
        if (!form.l_name.trim()) next.l_name = "Last name is required"
        if (!form.sex) next.sex = "Sex is required"
        if (!form.dob) next.dob = "Date of birth is required"
        if (!form.interment_type) next.interment_type = "Interment type is required"

        setErrors(next)
        return Object.keys(next).length === 0
    }

    /* ---------- Submit ---------- */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!validate() || !selectedClientId) return
        setSubmitting(true)
        try {
            const payload: CreateFuneralCaseRequest = {
                f_name: form.f_name,
                l_name: form.l_name,
                m_name: form.m_name ?? null,
                sex: form.sex,
                dob: form.dob,
                place_of_death: form.place_of_death ?? null,
                civil_status: form.civil_status ?? null,
                religion: form.religion ?? null,
                nationality: form.nationality ?? null,
                occupation: form.occupation ?? null,
                name_of_father: form.name_of_father ?? null,
                mother_maid_name: form.mother_maid_name ?? null,
                relationship: form.relationship ?? null,

                interment_type: form.interment_type,
                interment_date: form.interment_date ?? null,
                interment_time: to12Hour(form.interment_time ?? ""),
                interment_place: form.interment_place ?? null,

                ...(showNewPackage &&
                newPackage.service_package_id &&
                newPackage.service_start_date
                    ? {
                          new_package: {
                              service_package_id: newPackage.service_package_id,
                              service_start_date: newPackage.service_start_date,
                          },
                      }
                    : { client_package_id: form.client_package_id }),
            }

            const result = await createFuneralCase(selectedClientId, payload)
            if (result) {
                toast.success(result.message || "Funeral case created")
                onSuccess?.(result.data)
                onClose()
            } else {
                toast.error("Failed to create case")
            }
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
                    axiosError.response?.data?.message ?? "Failed to create case",
                )
            }
        } finally {
            setSubmitting(false)
        }
    }

    /* ---------- Derived text ---------- */
    const headerDescription =
        clientId && activeClient
            ? `Filing a case for ${activeClient.f_name} ${activeClient.l_name}`
            : "Pick a client, choose a package, then complete the deceased and interment details."

    const footerHint =
        hasClient && hasPackage
            ? "Ready to create"
            : "Complete the highlighted steps to continue"

    /* ============================================================
     * RENDER
     * ============================================================ */

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-w-6xl! max-h-[92vh] p-0 flex flex-col overflow-hidden">
                <Header
                    title="Create Funeral Case"
                    description={headerDescription}
                    hasClient={hasClient}
                    hasPackage={hasPackage}
                />

                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 overflow-hidden"
                >
                    {/* ---------- LEFT ---------- */}
                    <aside className="flex w-full max-w-sm shrink-0 flex-col overflow-y-auto border-r bg-muted/10 p-6 sm:max-w-md">
                        <ClientPicker
                            lockedClientId={clientId}
                            clients={clients}
                            selectedClientId={selectedClientId}
                            onSelect={setSelectedClientId}
                            loading={loadingClients}
                            error={errors.client}
                        />

                        <Separator className="my-6" />

                        <ClientPackagePicker
                            hasClient={hasClient}
                            packages={packages}
                            selectedPackageId={form.client_package_id ?? null}
                            onSelectPackage={(id) => {
                                setField("client_package_id", id)
                                setShowNewPackage(false)
                                setNewPackage({
                                    service_package_id: null,
                                    service_start_date: "",
                                })
                            }}
                            showNewPackage={showNewPackage}
                            onToggleNewPackage={(next) => {
                                setShowNewPackage(next)
                                if (next) setField("client_package_id", null)
                            }}
                            newPackage={newPackage}
                            onNewPackageChange={setNewPackage}
                            errors={errors}
                        />
                    </aside>

                    {/* ---------- RIGHT ---------- */}
                    <section className="flex min-w-0 flex-1 flex-col overflow-y-auto p-6">
                        <div className="space-y-6">
                            <div>
                                <div className="mb-3 flex items-center gap-2">
                                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                                        <User className="h-3.5 w-3.5 text-primary" />
                                    </div>
                                    <h3 className="text-sm font-semibold">
                                        Deceased Information
                                    </h3>
                                </div>
                                <DeceasedProfileFields
                                    values={form}
                                    onChange={setField}
                                    errors={errors}
                                />
                            </div>

                            <Separator />

                            <div>
                                <div className="mb-3 flex items-center gap-2">
                                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                                        <Package className="h-3.5 w-3.5 text-primary" />
                                    </div>
                                    <h3 className="text-sm font-semibold">
                                        Interment Details
                                    </h3>
                                </div>
                                <IntermentFields
                                    values={form}
                                    onChange={setField}
                                    errors={errors}
                                />
                            </div>
                        </div>
                    </section>
                </form>

                {/* ---------- FOOTER ---------- */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-t bg-background/95 px-6 py-4 backdrop-blur">
                    <p className="hidden text-xs text-muted-foreground sm:block">
                        {footerHint}
                    </p>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={submitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={submitting || !hasClient || !hasPackage}
                        >
                            {submitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Creating…
                                </>
                            ) : (
                                "Create Case"
                            )}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default CreateCaseModal