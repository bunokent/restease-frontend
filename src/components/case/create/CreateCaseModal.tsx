import { useState, useEffect, useMemo } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Package, User, Loader2, UserPlus } from "lucide-react"
import { toast } from "sonner"
import type { AxiosError } from "axios"

import type {
    CreateFuneralCaseRequest,
    FuneralCase,
    NewClientInline,
} from "@/types/case.type"
import type { Client, Beneficiary } from "@/types/plan.type"
import {
    createFuneralCase,
    createFuneralCaseWithNewClient,
} from "@/services/case.service"
import { fetchClients } from "@/services/plan.service"
import type { NewPackageValue } from "@/components/case/create/NewPackageForm"

import Header from "./Header"
import ClientPicker from "./ClientPicker"
import ClientPackagePicker, { type BeneficiaryOption } from "./ClientPackagePicker"
import DeceasedProfileFields from "./DeceasedProfileFields"
import IntermentFields from "./IntermentFields"
import NewClientFields from "./NewClientFields"

/* ============================================================
 * PROPS
 * ============================================================ */

interface Props {
    open: boolean
    onClose: () => void
    clientId: string | null
    clients?: Client[]
    onSuccess?: (newCase: FuneralCase) => void
}

/* ============================================================
 * DEFAULTS
 * ============================================================ */

type ClientMode = "existing" | "new"

const DEFAULT_NEW_CLIENT: NewClientInline = {
    name: "",
    sex: "male",
    dob: "",
    address: "",
    contact_number: "",
    civil_status: "single",
    email: "",
}

const DEFAULTS: CreateFuneralCaseRequest = {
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
    address: "",
    interment_type: "burial",
    interment_date: "",
    interment_time: "",
    interment_place: "",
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
    const [submitting, setSubmitting] = useState(false)
    const [clientMode, setClientMode] = useState<ClientMode>(
        clientId ? "existing" : "existing",
    )
    const [selectedClientId, setSelectedClientId] = useState<string | null>(clientId)
    const [newClient, setNewClient] = useState<NewClientInline>(DEFAULT_NEW_CLIENT)

    const [form, setForm] = useState<CreateFuneralCaseRequest>(DEFAULTS)
    const [errors, setErrors] = useState<Record<string, string>>({})

    const [clients, setClients] = useState<Client[]>(clientsProp)
    const [loadingClients, setLoadingClients] = useState(false)

    const [showNewPackage, setShowNewPackage] = useState(false)
    const [newPackage, setNewPackage] = useState<NewPackageValue>({
        service_package_id: null,
        service_start_date: "",
    })

    const [isPlanHolderDeceased, setIsPlanHolderDeceased] = useState(false)

    /* ---------- Derived ---------- */
    const hasExistingPackage = Boolean(form.client_package_id)
    const hasNewPackage =
        showNewPackage &&
        Boolean(newPackage.service_package_id) &&
        Boolean(newPackage.service_start_date)
    const hasPackage = hasExistingPackage || hasNewPackage

    const hasClient =
        clientMode === "existing"
            ? Boolean(selectedClientId)
            : Boolean(newClient.name.trim()) &&
              Boolean(newClient.dob) &&
              Boolean(newClient.address.trim()) &&
              Boolean(newClient.contact_number.trim())

    const activeClient = clients.find((c) => c.id === selectedClientId)
    const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState<number | null>(null)

    const packages =
        clientMode === "existing" && activeClient?.packages
            ? activeClient.packages.filter(
                  (p) => p.status === "ready_for_use" || p.status === "active",
              )
            : []

    /* ---------- Reset on open ---------- */
    useEffect(() => {
        if (open) {
            setClientMode("existing")
            setSelectedClientId(clientId)
            setNewClient(DEFAULT_NEW_CLIENT)
            setForm(DEFAULTS)
            setErrors({})
            setShowNewPackage(false)
            setNewPackage({ service_package_id: null, service_start_date: "" })
            setSelectedBeneficiaryId(null)
            setIsPlanHolderDeceased(false)
        }
    }, [open, clientId])

    /* ---------- Lazy-fetch clients ---------- */
    useEffect(() => {
        if (!open || clientId || clientsProp.length || clientMode !== "existing") return
        let cancelled = false
        setLoadingClients(true)
        fetchClients("")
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
    }, [open, clientId, clientsProp.length, clientMode])

    /* ---------- Reset package and prefill address when client changes ---------- */
    useEffect(() => {
        const clientAddress =
            clientMode === "existing"
                ? clients.find((c) => c.id === selectedClientId)?.address
                : newClient.address

        setForm((prev) => ({
            ...prev,
            client_package_id: null,
            // Default the case address from the client, but keep any manual edit.
            address: clientAddress?.trim() ? clientAddress : prev.address,
        }))
        setShowNewPackage(false)
        setSelectedBeneficiaryId(null)
        setIsPlanHolderDeceased(false)
    }, [selectedClientId, clientMode, clients, newClient.address])

    /* ---------- Field updaters ---------- */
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

    const setNewClientField = <K extends keyof NewClientInline>(
        key: K,
        value: NewClientInline[K],
    ) => {
        setNewClient((prev) => ({ ...prev, [key]: value }))
        setErrors((prev) => {
            const path = `new_client.${String(key)}`
            if (!prev[path]) return prev
            const next = { ...prev }
            delete next[path]
            return next
        })
    }

    /* ---------- Validation ---------- */
    const validate = (): boolean => {
        const next: Record<string, string> = {}

        // Client side
        if (clientMode === "existing") {
            if (!selectedClientId) next.client = "Please select a client"
        } else {
            if (!newClient.name.trim()) next["new_client.name"] = "Full name is required"
            if (!newClient.dob) next["new_client.dob"] = "Date of birth is required"
            if (!newClient.address.trim())
                next["new_client.address"] = "Address is required"
            if (!newClient.contact_number.trim())
                next["new_client.contact_number"] = "Contact number is required"
            if (newClient.email && !/^\S+@\S+\.\S+$/.test(newClient.email)) {
                next["new_client.email"] = "Invalid email address"
            }
        }

        // Package side
        if (!form.client_package_id && !showNewPackage) {
            next.client_package_id = "Select a package or create a new one"
        }
        if (showNewPackage) {
            if (!newPackage.service_package_id)
                next["new_package.service_package_id"] = "Service package is required"
            if (!newPackage.service_start_date)
                next["new_package.service_start_date"] = "Service start date is required"
        }

        // Case address
        if (!form.address.trim()) next.address = "Address is required"

        // Deceased
        if (!form.f_name.trim()) next.f_name = "First name is required"
        if (!form.l_name.trim()) next.l_name = "Last name is required"
        if (!form.sex) next.sex = "Sex is required"
        if (!form.dob) next.dob = "Date of birth is required"
        if (!form.interment_type) next.interment_type = "Interment type is required"

        setErrors(next)
        return Object.keys(next).length === 0
    }

    // Beneficiary Name Parser
    const parseBeneficiaryName = (raw: string) => {
        const [l_name = "", f_name = "", m_name = ""] = raw
            .split(",")
            .map((s) => s.trim())

        return { f_name, l_name, m_name: m_name || null }
    }

    // Beneficiary Birthdate parser
    const parseBirthdate = (display: string): string => {
        if (!display) return ""
        if (/^\d{4}-\d{2}-\d{2}$/.test(display)) return display

        const d = new Date(display)
        if (isNaN(d.getTime())) return ""

        const yyyy = d.getFullYear()
        const mm = String(d.getMonth() + 1).padStart(2, "0")
        const dd = String(d.getDate()).padStart(2, "0")
        return `${yyyy}-${mm}-${dd}`
    }

    /* ---------- Beneficiary autofill ---------- */
    const handleBeneficiarySelect = (b: BeneficiaryOption) => {
        const { f_name, l_name, m_name } = parseBeneficiaryName(b.name)
        const dob = parseBirthdate(b.beneficiary_birthdate)

        setForm((prev) => ({
            ...prev,
            f_name,
            l_name,
            m_name: m_name ?? "",
            dob: dob ?? prev.dob,
            relationship: b.beneficiary_relationship || prev.relationship,
        }))

        // Only track an ID for real beneficiaries — not the synthetic plan holder
        setSelectedBeneficiaryId(b.isPlanHolder ? null : b.id)
        setIsPlanHolderDeceased(Boolean(b.isPlanHolder))

        setErrors((prev) => {
            const next = { ...prev }
            delete next.f_name
            delete next.l_name
            delete next.m_name
            delete next.dob
            delete next.relationship
            return next
        })

        toast.success(
            b.isPlanHolder
                ? `Pre-filled from plan holder: ${b.name}`
                : `Pre-filled from ${b.name}`
        )
    }

    /* ---------- Submit ---------- */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!validate()) return
        setSubmitting(true)

        try {
            const payload: CreateFuneralCaseRequest = {
                // Deceased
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

                // Case address (defaulted from the client, still editable)
                address: form.address.trim(),

                // Interment
                interment_type: form.interment_type,
                interment_date: form.interment_date ?? null,
                interment_time: form.interment_time || null,
                interment_place: form.interment_place ?? null,

                // Package — mutually exclusive
                ...(hasNewPackage
                    ? {
                          new_package: {
                              service_package_id: newPackage.service_package_id!,
                              service_start_date: newPackage.service_start_date,
                          },
                      }
                    : { client_package_id: form.client_package_id }),

                // Inline client — only when registering new
                ...(clientMode === "new"
                    ? {
                          new_client: {
                              name: newClient.name.trim(),
                              sex: newClient.sex,
                              dob: newClient.dob,
                              address: newClient.address.trim(),
                              contact_number: newClient.contact_number.trim(),
                              civil_status: newClient.civil_status,
                              email: newClient.email?.trim() || null,
                          },
                      }
                    : {}),

                // beneficiary (only when an existing package is used)
                ...(selectedBeneficiaryId && !hasNewPackage
                    ? { beneficiary_id: selectedBeneficiaryId }
                    : {}),
                
                 // Plan holder as the deceased
                ...(isPlanHolderDeceased && !hasNewPackage
                    ? { is_plan_holder: true }
                    : {}),
            }

            // Existing client → route-bound endpoint
            // New client     → inline endpoint (no client in route)
            const result =
                clientMode === "existing" && selectedClientId
                    ? await createFuneralCase(selectedClientId, payload)
                    : await createFuneralCaseWithNewClient(payload)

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

    /* ---------- Copy ---------- */
    const headerDescription = useMemo(() => {
        if (clientMode === "new") {
            return "Register a new client and file their first funeral case."
        }
        if (clientId && activeClient) {
            return `Filing a case for ${activeClient.f_name} ${activeClient.l_name}`
        }
        return "Pick a client, choose a package, then complete the deceased and interment details."
    }, [clientMode, clientId, activeClient])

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
                        {/* Mode toggle — hidden if a client is locked via props */}
                        {!clientId && (
                            <div className="mb-4 flex rounded-md border p-1">
                                <button
                                    type="button"
                                    onClick={() => setClientMode("existing")}
                                    className={`flex-1 rounded-sm px-3 py-1.5 text-xs font-medium transition ${
                                        clientMode === "existing"
                                            ? "bg-primary text-primary-foreground"
                                            : "text-muted-foreground hover:bg-muted"
                                    }`}
                                >
                                    Existing Client
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setClientMode("new")}
                                    className={`flex flex-1 items-center justify-center gap-1 rounded-sm px-3 py-1.5 text-xs font-medium transition ${
                                        clientMode === "new"
                                            ? "bg-primary text-primary-foreground"
                                            : "text-muted-foreground hover:bg-muted"
                                    }`}
                                >
                                    <UserPlus className="h-3 w-3" />
                                    New Client
                                </button>
                            </div>
                        )}

                        {clientMode === "existing" ? (
                            <ClientPicker
                                lockedClientId={clientId}
                                clients={clients}
                                selectedClientId={selectedClientId}
                                onSelect={setSelectedClientId}
                                loading={loadingClients}
                                error={errors.client}
                            />
                        ) : (
                            <NewClientFields
                                values={newClient}
                                onChange={setNewClientField}
                                errors={errors}
                            />
                        )}

                        <Separator className="my-6" />

                        <ClientPackagePicker
                            hasClient={hasClient}
                            client={activeClient} 
                            packages={packages}
                            selectedPackageId={form.client_package_id ?? null}
                            onSelectPackage={(id) => {
                                setField("client_package_id", id)
                                setShowNewPackage(false)
                                setNewPackage({
                                    service_package_id: null,
                                    service_start_date: "",
                                })
                                setSelectedBeneficiaryId(null)
                            }}
                            showNewPackage={showNewPackage}
                            onToggleNewPackage={(next) => {
                                setShowNewPackage(next)
                                if (next) setField("client_package_id", null)
                            }}
                            newPackage={newPackage}
                            onNewPackageChange={setNewPackage}
                            onBeneficiarySelect={handleBeneficiarySelect}
                            selectedBeneficiaryId={selectedBeneficiaryId}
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
                            onClick={handleSubmit}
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