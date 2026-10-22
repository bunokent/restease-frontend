import { useState, useEffect, useMemo, useCallback } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"
import { Package, User, Loader2, UserPlus, TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import type { AxiosError } from "axios"

import type {
    CreateFuneralCaseRequest,
    FuneralCase,
    NewClientInline,
} from "@/types/case.type"
import type { BodyRetrievalRecord } from "@/types/bodyRetrieval.type"
import type { Client } from "@/types/plan.type"
import {
    createFuneralCase,
    createFuneralCaseWithNewClient,
} from "@/services/case.service"
import { fetchClients } from "@/services/plan.service"
import type { NewPackageValue } from "@/components/case/create/NewPackageForm"

import Header from "./Header"
import BodyRetrievalPicker from "./BodyRetrievalPicker"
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
    body_retrieval_record_id: "",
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
 * NAME HELPERS — used to work out whether the deceased is the
 * client / plan holder themselves.
 * ============================================================ */

type NameParts = {
    f_name?: string | null
    m_name?: string | null
    l_name?: string | null
    dob?: string | null
}

const normalize = (value?: string | null) =>
    (value ?? "").trim().toLowerCase().replace(/\s+/g, " ")

/** True when both names are present and identical once normalized. */
const sameName = (a?: string | null, b?: string | null): boolean => {
    const normalized = normalize(a)
    return normalized !== "" && normalized === normalize(b)
}

/** "l_name, f_name, m_name" → the individual name parts. */
const parseInlineName = (raw: string): NameParts => {
    const [l_name = "", f_name = "", m_name = ""] = (raw ?? "")
        .split(",")
        .map((s) => s.trim())

    return { f_name, l_name, m_name: m_name || null }
}

/** Comparable `YYYY-MM-DD` for both ISO and "F j, Y" dates. */
const toDateKey = (value?: string | null): string | null => {
    if (!value) return null

    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
    if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`

    const d = new Date(value)
    if (isNaN(d.getTime())) return null

    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate(),
    ).padStart(2, "0")}`
}

/**
 * True when both identities are the same person.
 *
 * The first and last names have to line up; when both sides carry a date
 * of birth it has to line up as well. The middle name is not compared —
 * it is regularly missing on one of the two sides.
 *
 * Mirrors `FuneralCaseController::isSamePerson()` on the server.
 */
const isSamePerson = (
    a?: NameParts | null,
    b?: NameParts | null,
): boolean => {
    if (!a || !b) return false
    if (!sameName(a.f_name, b.f_name)) return false
    if (!sameName(a.l_name, b.l_name)) return false

    const dobA = toDateKey(a.dob)
    const dobB = toDateKey(b.dob)
    if (dobA && dobB) return dobA === dobB

    return true
}

/* ============================================================
 * MAIN
 * ============================================================ */

/**
 * The form itself. It is only mounted while the dialog is open, so every
 * piece of state starts fresh on each opening — no reset effect needed.
 */
const CaseForm = ({
    onClose,
    clientId,
    clients: clientsProp = [],
    onSuccess,
}: Props) => {
    const [submitting, setSubmitting] = useState(false)
    const [clientMode, setClientMode] = useState<ClientMode>("existing")
    const [selectedClientId, setSelectedClientId] = useState<string | null>(clientId)
    const [newClient, setNewClient] = useState<NewClientInline>(DEFAULT_NEW_CLIENT)

    const [form, setForm] = useState<CreateFuneralCaseRequest>(DEFAULTS)
    const [errors, setErrors] = useState<Record<string, string>>({})

    const [clients, setClients] = useState<Client[]>(clientsProp)
    const [loadingClients, setLoadingClients] = useState(
        !clientId && clientsProp.length === 0,
    )

    const [showNewPackage, setShowNewPackage] = useState(false)
    const [newPackage, setNewPackage] = useState<NewPackageValue>({
        service_package_id: null,
        service_start_date: "",
    })

    /* ---------- Body retrieval record ---------- */
    const [retrievalRecord, setRetrievalRecord] = useState<BodyRetrievalRecord | null>(null)

    /* ---------- Who the deceased is ---------- */
    const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState<number | null>(null)
    /** The picked beneficiary — kept so its identity can be compared. */
    const [selectedBeneficiary, setSelectedBeneficiary] =
        useState<BeneficiaryOption | null>(null)
    /**
     * The user's own choice — it wins over the automatic guess.
     * `null` means the user has not decided yet, so the guess applies.
     */
    const [manualPlanHolder, setManualPlanHolder] = useState<boolean | null>(null)
    /** True once the user types their own case address. */
    const [addressTouched, setAddressTouched] = useState(false)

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

    const hasRetrieval = Boolean(retrievalRecord)

    const activeClient = clients.find((c) => c.id === selectedClientId)

    const packages =
        clientMode === "existing" && activeClient?.packages
            ? activeClient.packages.filter(
                  (p) => p.status === "ready_for_use" || p.status === "active",
              )
            : []

    /* ---------- Guess whether the deceased is the plan holder ---------- */
    /** The identity recorded on the retrieval, before any corrections. */
    const recordIdentity = useMemo<NameParts | null>(() => {
        const profile = retrievalRecord?.deceased_profile
        return profile
            ? { f_name: profile.f_name, l_name: profile.l_name, dob: profile.dob }
            : null
    }, [retrievalRecord])

    /** The identity the case is being linked to. */
    const clientIdentity = useMemo<NameParts | null>(() => {
        if (clientMode === "existing") {
            return activeClient
                ? {
                      f_name: activeClient.f_name,
                      l_name: activeClient.l_name,
                      dob: activeClient.dob,
                  }
                : null
        }

        const parts = parseInlineName(newClient.name)
        return {
            f_name: parts.f_name,
            l_name: parts.l_name,
            dob: newClient.dob || null,
        }
    }, [clientMode, activeClient, newClient.name, newClient.dob])

    /** The chosen beneficiary, unless it is the synthetic plan holder. */
    const beneficiaryIdentity = useMemo<NameParts | null>(() => {
        if (!selectedBeneficiary || selectedBeneficiary.isPlanHolder) return null

        const parts = parseInlineName(selectedBeneficiary.name)
        return {
            f_name: parts.f_name,
            l_name: parts.l_name,
            dob: selectedBeneficiary.beneficiary_birthdate || null,
        }
    }, [selectedBeneficiary])

    const autoPlanHolder = useMemo(
        () => isSamePerson(recordIdentity, clientIdentity),
        [recordIdentity, clientIdentity],
    )

    /* An explicit choice always wins over the automatic guess. */
    const isPlanHolderDeceased = manualPlanHolder ?? autoPlanHolder

    /**
     * Whether the client is the deceased on the record.
     *
     * `unknown` while no client is picked (or the new client has no name
     * yet) — there is nothing to compare against then.
     */
    const planHolderStatus = useMemo<"unknown" | "match" | "mismatch">(() => {
        if (!recordIdentity) return "unknown"
        if (!clientIdentity?.f_name || !clientIdentity?.l_name) return "unknown"

        return isSamePerson(recordIdentity, clientIdentity) ? "match" : "mismatch"
    }, [recordIdentity, clientIdentity])

    /**
     * Only the plan holder or a beneficiary that is the deceased on the
     * record may be clicked. Everybody else may belong to the package but
     * is not the person this case is about.
     */
    const canLinkPerson = useCallback(
        (person: BeneficiaryOption): boolean => {
            if (!recordIdentity) return true

            if (person.isPlanHolder) {
                return isSamePerson(recordIdentity, clientIdentity)
            }

            const parts = parseInlineName(person.name)
            return isSamePerson(recordIdentity, {
                f_name: parts.f_name,
                l_name: parts.l_name,
                dob: person.beneficiary_birthdate || null,
            })
        },
        [recordIdentity, clientIdentity],
    )

    /** "Juan Dela Cruz" — shown next to the restricted picker. */
    const deceasedDisplayName = useMemo(() => {
        const profile = retrievalRecord?.deceased_profile
        if (!profile) return null

        return [profile.f_name, profile.l_name].filter(Boolean).join(" ") || null
    }, [retrievalRecord])

    /**
     * The retrieval record fixes who the deceased is. The client itself may
     * be anybody — it merely owns the package — but a plan holder or
     * beneficiary linked as the deceased has to match the record.
     *
     * Mirrors `FuneralCaseController::assertDeceasedMatchesLinkedPerson()`.
     */
    const identityError = useMemo<{ field: string; message: string } | null>(() => {
        // Without a retrieval record the deceased is entered by hand.
        if (!recordIdentity) return null

        if (
            beneficiaryIdentity &&
            !isSamePerson(recordIdentity, beneficiaryIdentity)
        ) {
            return {
                field: "beneficiary_id",
                message:
                    "The selected beneficiary does not match the deceased on the retrieval record.",
            }
        }

        if (isPlanHolderDeceased && planHolderStatus === "mismatch") {
            return {
                field: "client",
                message:
                    "The deceased on the retrieval record is not the plan holder, so the client cannot be marked deceased.",
            }
        }

        return null
    }, [
        recordIdentity,
        beneficiaryIdentity,
        isPlanHolderDeceased,
        planHolderStatus,
    ])

    /**
     * The case address defaults to the client's address, but a manual edit
     * always wins.
     */
    const clientAddress =
        clientMode === "existing"
            ? clients.find((c) => c.id === selectedClientId)?.address
            : newClient.address

    const caseAddress =
        !addressTouched && clientAddress?.trim() ? clientAddress : form.address

    /* ---------- Lazy-fetch clients ---------- */
    useEffect(() => {
        if (clientId || clientsProp.length || clientMode !== "existing") return
        let cancelled = false
        fetchClients("")
            .then((res: unknown) => {
                if (cancelled) return
                const payload = res as Client[] | { data?: Client[] }
                setClients(
                    Array.isArray(payload) ? payload : (payload?.data ?? []),
                )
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
    }, [clientId, clientsProp.length, clientMode])

    /* ---------- Field updaters ---------- */
    const setField = <K extends keyof CreateFuneralCaseRequest>(
        key: K,
        value: CreateFuneralCaseRequest[K],
    ) => {
        setForm((prev) => ({ ...prev, [key]: value }))
        if (key === "address") setAddressTouched(true)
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

    /* ---------- Client / mode changes ---------- */

    /** A package always belongs to one client — drop the old selection. */
    const resetPackageSelection = () => {
        setForm((prev) => ({ ...prev, client_package_id: null }))
        setShowNewPackage(false)
        setSelectedBeneficiaryId(null)
        setSelectedBeneficiary(null)
        setManualPlanHolder(null)
    }

    const handleClientSelect = (id: string | null) => {
        setSelectedClientId(id)
        resetPackageSelection()
    }

    const handleClientModeChange = (mode: ClientMode) => {
        setClientMode(mode)
        resetPackageSelection()
    }

    /* ---------- Body retrieval pick ---------- */
    const handleRetrievalSelect = (record: BodyRetrievalRecord | null) => {
        setRetrievalRecord(record)
        setSelectedBeneficiaryId(null)
        setSelectedBeneficiary(null)
        setManualPlanHolder(null)

        if (!record) {
            setForm(() => ({ ...DEFAULTS, address: caseAddress }))
            return
        }

        const p = record.deceased_profile

        setForm((prev) => ({
            ...prev,
            body_retrieval_record_id: record.id,
            f_name: p?.f_name ?? "",
            l_name: p?.l_name ?? "",
            m_name: p?.m_name ?? "",
            sex: p?.sex ?? "male",
            dob: p?.dob ?? "",
            place_of_death: p?.place_of_death ?? "",
            civil_status: p?.civil_status ?? "single",
            religion: p?.religion ?? "",
            nationality: p?.nationality ?? "",
            occupation: p?.occupation ?? "",
            name_of_father: p?.name_of_father ?? "",
            mother_maid_name: p?.mother_maid_name ?? "",
            relationship: p?.relationship ?? "",
        }))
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
        if (!caseAddress.trim()) next.address = "Address is required"

        // Deceased
        if (!form.f_name?.trim()) next.f_name = "First name is required"
        if (!form.l_name?.trim()) next.l_name = "Last name is required"
        if (!form.sex) next.sex = "Sex is required"
        if (!form.interment_type) next.interment_type = "Interment type is required"

        // The linked person has to be the deceased on the retrieval record.
        if (identityError && !next[identityError.field]) {
            next[identityError.field] = identityError.message
        }

        setErrors(next)
        return Object.keys(next).length === 0
    }

    /* ---------- Beneficiary / plan holder pick ---------- */
    const handleBeneficiarySelect = (b: BeneficiaryOption) => {
        const isPlanHolder = Boolean(b.isPlanHolder)

        // Only track an ID for real beneficiaries — not the synthetic plan holder
        setSelectedBeneficiaryId(isPlanHolder ? null : b.id)
        setSelectedBeneficiary(isPlanHolder ? null : b)
        setManualPlanHolder(isPlanHolder)

        // The deceased's identity comes from the body retrieval record, so the
        // beneficiary only contributes the relationship to the client.
        setForm((prev) => ({
            ...prev,
            relationship: isPlanHolder
                ? "Plan Holder"
                : b.beneficiary_relationship || prev.relationship,
        }))

        // A mismatch is surfaced as a blocking error on submit — the pick
        // itself is still allowed so the user can see who they picked.
        toast.success(
            isPlanHolder
                ? `The plan holder is the deceased — their status becomes "deceased"`
                : `Deceased linked to ${b.name}`,
        )
    }

    /* ---------- Plan holder toggle ---------- */
    const handlePlanHolderToggle = (checked: boolean) => {
        setManualPlanHolder(checked)

        if (checked) {
            setSelectedBeneficiaryId(null)
            setSelectedBeneficiary(null)
            setForm((prev) => ({ ...prev, relationship: "Plan Holder" }))
        }
    }

    /* ---------- Submit ---------- */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!validate()) return
        setSubmitting(true)

        try {
            const payload: CreateFuneralCaseRequest = {
                // The retrieval record this case is filed from, when one
                // was picked — the case may also be filed from scratch.
                body_retrieval_record_id: retrievalRecord?.id ?? null,

                // Deceased — corrections on top of the retrieval record
                f_name: form.f_name?.trim() || null,
                l_name: form.l_name?.trim() || null,
                m_name: form.m_name?.trim() || null,
                sex: form.sex ?? null,
                dob: form.dob || null,
                place_of_death: form.place_of_death?.trim() || null,
                civil_status: form.civil_status ?? null,
                religion: form.religion?.trim() || null,
                nationality: form.nationality?.trim() || null,
                occupation: form.occupation?.trim() || null,
                name_of_father: form.name_of_father?.trim() || null,
                mother_maid_name: form.mother_maid_name?.trim() || null,
                relationship: form.relationship?.trim() || null,

                // Case address (defaulted from the client, still editable)
                address: caseAddress.trim(),

                // Interment
                interment_type: form.interment_type,
                interment_date: form.interment_date || null,
                interment_time: form.interment_time || null,
                interment_place: form.interment_place?.trim() || null,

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

                // The deceased may be the client / plan holder themselves
                is_plan_holder: isPlanHolderDeceased,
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
        if (!retrievalRecord) {
            return "Optionally file from a body retrieval record, then link a client and a package and complete the interment details."
        }
        if (clientMode === "new") {
            return "Register a new client and file their first funeral case."
        }
        if (clientId && activeClient) {
            return `Filing a case for ${activeClient.f_name} ${activeClient.l_name}`
        }
        return "Pick a client, choose a package, then complete the interment details."
    }, [clientMode, clientId, activeClient, retrievalRecord])

    const footerHint = identityError
        ? identityError.message
        : hasClient && hasPackage
          ? "Ready to create"
          : "Complete the highlighted steps to continue"

    /* ============================================================
     * RENDER
     * ============================================================ */

    return (
        <>
            <Header
                title="Create Funeral Case"
                description={headerDescription}
                hasRetrieval={hasRetrieval}
                hasClient={hasClient}
                hasPackage={hasPackage}
            />

            <form
                onSubmit={handleSubmit}
                className="flex min-h-0 flex-1 overflow-hidden"
            >
                {/* ---------- LEFT ---------- */}
                <aside className="flex w-full max-w-sm shrink-0 flex-col overflow-y-auto border-r bg-muted/10 p-6 sm:max-w-md">
                    {/* ---------- Body retrieval record ---------- */}
                    <BodyRetrievalPicker
                        value={retrievalRecord?.id ?? null}
                        onSelect={handleRetrievalSelect}
                        error={errors.body_retrieval_record_id}
                    />

                    <Separator className="my-6" />

                    {/* Mode toggle — hidden if a client is locked via props */}
                    {!clientId && (
                        <div className="mb-4 flex rounded-md border p-1">
                            <button
                                type="button"
                                onClick={() => handleClientModeChange("existing")}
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
                                onClick={() => handleClientModeChange("new")}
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
                            onSelect={handleClientSelect}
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
                            setSelectedBeneficiary(null)
                            setManualPlanHolder(null)
                        }}
                        showNewPackage={showNewPackage}
                        onToggleNewPackage={(next) => {
                            setShowNewPackage(next)
                            if (next) setField("client_package_id", null)
                        }}
                        newPackage={newPackage}
                        onNewPackageChange={setNewPackage}
                        onBeneficiarySelect={handleBeneficiarySelect}
                        canSelectPerson={canLinkPerson}
                        deceasedName={deceasedDisplayName}
                        selectedBeneficiaryId={selectedBeneficiaryId}
                        errors={errors}
                    />

                    {identityError && (
                        <div className="mt-3 flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-2.5 text-[11px] text-destructive">
                            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>{identityError.message}</span>
                        </div>
                    )}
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

                            {/* ---------- Plan holder flag ---------- */}
                            <label
                                className={
                                    "mb-4 flex items-start gap-2.5 rounded-lg border bg-muted/20 p-3 " +
                                    (planHolderStatus === "mismatch"
                                        ? "opacity-60"
                                        : "cursor-pointer")
                                }
                            >
                                <Checkbox
                                    checked={isPlanHolderDeceased}
                                    disabled={planHolderStatus === "mismatch"}
                                    onCheckedChange={(checked) =>
                                        handlePlanHolderToggle(checked === true)
                                    }
                                    className="mt-0.5"
                                />
                                <span className="text-xs">
                                    <span className="font-medium">
                                        The deceased is the plan holder
                                    </span>
                                    <span className="mt-0.5 block text-[11px] text-muted-foreground">
                                        {planHolderStatus === "mismatch"
                                            ? "The deceased on the retrieval record is not the plan holder."
                                            : planHolderStatus === "unknown" && recordIdentity
                                              ? "Pick the client to confirm whether they are the deceased."
                                              : "The client's plan holder status becomes \"deceased\"."}
                                    </span>
                                </span>
                            </label>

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
                                values={{ ...form, address: caseAddress }}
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
                        disabled={
                            submitting ||
                            !hasClient ||
                            !hasPackage ||
                            Boolean(identityError)
                        }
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
        </>
    )
}

/* ============================================================
 * SHELL — the dialog wrapper
 * ============================================================ */

const CreateCaseModal = (props: Props) => (
    <Dialog
        open={props.open}
        onOpenChange={(o) => !o && props.onClose()}
    >
        <DialogContent className="max-w-6xl! max-h-[92vh] p-0 flex flex-col overflow-hidden">
            {/* Mounted only while open, so the form always starts fresh. */}
            {props.open && <CaseForm {...props} key={props.clientId ?? "all"} />}
        </DialogContent>
    </Dialog>
)

export default CreateCaseModal
