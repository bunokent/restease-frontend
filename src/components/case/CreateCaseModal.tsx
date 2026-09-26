import * as React from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Search,
    User,
    UserPlus,
    Package,
    ChevronRight,
    Check,
    X,
    AlertCircle,
    Loader2,
} from "lucide-react"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import type {
    CreateFuneralCaseRequest,
    FuneralCase,
} from "@/types/case.type"
import type { Client } from "@/types/plan.type"
import { createFuneralCase } from "@/services/case.service"
import { fetchClients } from "@/services/plan.service"
import NewPackageForm, {
    type NewPackageValue,
} from "@/components/case/create/NewPackageForm"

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
 * FIELD LABEL (with Required/Optional suffix)
 * ============================================================ */

const FieldLabel = ({
    children,
    required,
    optional,
    htmlFor,
}: {
    children: React.ReactNode
    required?: boolean
    optional?: boolean
    htmlFor?: string
}) => (
    <Label htmlFor={htmlFor}>
        {children}
        {required && <span className="ml-0.5 text-red-500">*</span>}
        {optional && !required && (
            <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                (Optional)
            </span>
        )}
    </Label>
)

/* ============================================================
 * STEP INDICATOR
 * ============================================================ */

const StepBadge = ({
    step,
    label,
    active,
    done,
}: {
    step: number
    label: string
    active: boolean
    done: boolean
}) => (
    <div className="flex items-center gap-2">
        <div
            className={
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors " +
                (done
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/30 bg-background text-muted-foreground")
            }
        >
            {done ? <Check className="h-3 w-3" /> : step}
        </div>
        <span
            className={
                "text-xs font-medium " +
                (active || done ? "text-foreground" : "text-muted-foreground")
            }
        >
            {label}
        </span>
    </div>
)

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
    const [selectedClientId, setSelectedClientId] = React.useState<string | null>(clientId)
    const [form, setForm] = React.useState<CreateFuneralCaseRequest>(DEFAULTS)
    const [errors, setErrors] = React.useState<Record<string, string>>({})

    /* Client list (fallback fetch when opened without a locked client) */
    const [clients, setClients] = React.useState<Client[]>(clientsProp)
    const [loadingClients, setLoadingClients] = React.useState(false)
    const [clientSearch, setClientSearch] = React.useState("")

    /* Inline "add package" panel */
    const [showAddPackage, setShowAddPackage] = React.useState(false)
        const [newPackage, setNewPackage] = React.useState<NewPackageValue>({
        service_package_id: null,
        service_start_date: "",
    })

    const hasExistingPackage = Boolean(form.client_package_id)
    const hasNewPackage =
        showAddPackage &&
        Boolean(newPackage.service_package_id) &&
        Boolean(newPackage.service_start_date)

    const hasPackage = hasExistingPackage || hasNewPackage

    /* Reset on open */
    React.useEffect(() => {
        if (open) {
            setSelectedClientId(clientId)
            setForm(DEFAULTS)
            setErrors({})
            setClientSearch("")
            setShowAddPackage(false)
            setNewPackage({ service_package_id: null, service_start_date: "" }) 
        }
    }, [open, clientId])

    /* Lazy-fetch clients if the picker is visible and no list was passed */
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

    /* Clear package when client changes */
    React.useEffect(() => {
        if (!clientId) setForm((prev) => ({ ...prev, client_package_id: null }))
        setShowAddPackage(false)
    }, [selectedClientId, clientId])

    /* Filtered client list */
    const filteredClients = React.useMemo(() => {
        const term = clientSearch.toLowerCase().trim()
        if (!term) return clients
        return clients.filter((c) => {
            const full = `${c.f_name ?? ""} ${c.l_name ?? ""}`.toLowerCase()
            return (
                full.includes(term) ||
                c.contact_number?.toLowerCase().includes(term) ||
                c.email?.toLowerCase().includes(term)
            )
        })
    }, [clients, clientSearch])

    /* Field updater */
    const setField = <K extends keyof CreateFuneralCaseRequest>(
        key: K,
        value: CreateFuneralCaseRequest[K],
    ) => {
        setForm((prev) => ({ ...prev, [key]: value }))
        if (errors[key as string]) {
            setErrors((prev) => {
                const next = { ...prev }
                delete next[key as string]
                return next
            })
        }
    }

    /* Validation */
    const validate = (): boolean => {
        const next: Record<string, string> = {}

        if (!selectedClientId) next.client = "Please select a client"

        if (!form.client_package_id && !showAddPackage) {
            next.client_package_id = "Select a package or create a new one"
        }

        if (showAddPackage) {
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

    /* Submit */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!validate() || !selectedClientId) return
        setSubmitting(true)
        try {
            const payload: CreateFuneralCaseRequest = {
                // deceased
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

                // funeral
                interment_type: form.interment_type,
                interment_date: form.interment_date ?? null,
                interment_time: to12Hour(form.interment_time ?? ""),
                interment_place: form.interment_place ?? null,

                // package — exactly one
                ...(showAddPackage && newPackage.service_package_id && newPackage.service_start_date
                    ? {
                        new_package: {
                            service_package_id: newPackage.service_package_id,
                            service_start_date: newPackage.service_start_date,
                        },
                    }
                    : {
                        client_package_id: form.client_package_id,
                    }),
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

    /* Step progression */
    const hasClient = Boolean(selectedClientId)
    // const hasPackage = Boolean(form.client_package_id)

    /* ============================================================
     * RENDER
     * ============================================================ */

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-w-6xl! max-h-[92vh] p-0 flex flex-col overflow-hidden">
                {/* ============================================================
                 * HEADER
                 * ============================================================ */}
                <DialogHeader className="shrink-0 border-b bg-muted/30 px-6 pb-4 pt-6">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <DialogTitle className="text-lg font-semibold">
                                Create Funeral Case
                            </DialogTitle>
                            <DialogDescription className="mt-0.5">
                                {clientId && activeClient
                                    ? `Filing a case for ${activeClient.f_name} ${activeClient.l_name}`
                                    : "Pick a client, choose a package, then complete the deceased and interment details."}
                            </DialogDescription>
                        </div>

                        {/* Step indicator */}
                        <div className="hidden items-center gap-4 sm:flex">
                            <StepBadge
                                step={1}
                                label="Client"
                                active={!hasClient}
                                done={hasClient}
                            />
                            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                            <StepBadge
                                step={2}
                                label="Package"
                                active={hasClient && !hasPackage}
                                done={hasPackage}
                            />
                            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                            <StepBadge
                                step={3}
                                label="Details"
                                active={hasClient && hasPackage}
                                done={false}
                            />
                        </div>
                    </div>
                </DialogHeader>

                {/* ============================================================
                 * BODY — 2 columns
                 * ============================================================ */}
                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 overflow-hidden"
                >
                    {/* ---------- LEFT: Client + Package ---------- */}
                    <aside className="flex w-full max-w-sm shrink-0 flex-col overflow-y-auto border-r bg-muted/10 p-6 sm:max-w-md">
                        {/* CLIENT PICKER */}
                        {!clientId ? (
                            <div className="space-y-3">
                                <div className="flex items-center gap-2">
                                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                                        <UserPlus className="h-3.5 w-3.5 text-primary" />
                                    </div>
                                    <h3 className="text-sm font-semibold">
                                        Select Client{" "}
                                        <span className="text-red-500">*</span>
                                    </h3>
                                </div>

                                <div className="relative">
                                    <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        placeholder="Search by name, phone, or email…"
                                        value={clientSearch}
                                        onChange={(e) => setClientSearch(e.target.value)}
                                        className="h-9 pl-8"
                                    />
                                </div>

                                <div className="max-h-64 overflow-y-auto rounded-md border">
                                    {loadingClients ? (
                                        <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
                                            <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                                            Loading clients…
                                        </div>
                                    ) : filteredClients.length === 0 ? (
                                        <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                                            No clients match your search.
                                        </div>
                                    ) : (
                                        filteredClients.map((c) => {
                                            const isActive = c.id === selectedClientId
                                            const activePkgs =
                                                c.packages?.filter(
                                                    (p) => p.status === "active",
                                                ).length ?? 0
                                            return (
                                                <button
                                                    type="button"
                                                    key={c.id}
                                                    onClick={() => {
                                                        setSelectedClientId(c.id)
                                                        setClientSearch("")
                                                    }}
                                                    className={
                                                        "flex w-full items-center justify-between gap-2 border-b px-3 py-2 text-left text-sm transition-colors last:border-b-0 hover:bg-accent " +
                                                        (isActive ? "bg-primary/5" : "")
                                                    }
                                                >
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate font-medium">
                                                            {c.f_name} {c.l_name}
                                                        </p>
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            {c.contact_number ||
                                                                c.email ||
                                                                "No contact"}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Badge
                                                            variant={
                                                                activePkgs > 0
                                                                    ? "default"
                                                                    : "outline"
                                                            }
                                                            className="text-[10px]"
                                                        >
                                                            {activePkgs} pkg
                                                        </Badge>
                                                        {isActive && (
                                                            <Check className="h-4 w-4 text-primary" />
                                                        )}
                                                    </div>
                                                </button>
                                            )
                                        })
                                    )}
                                </div>

                                {errors.client && (
                                    <p className="text-xs text-destructive">
                                        {errors.client}
                                    </p>
                                )}
                            </div>
                        ) : (
                            /* Locked client display */
                            activeClient && (
                                <div className="rounded-lg border bg-background p-3">
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                                            <User className="h-4 w-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold">
                                                {activeClient.f_name}{" "}
                                                {activeClient.l_name}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {activeClient.contact_number ||
                                                    activeClient.email ||
                                                    "No contact"}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )
                        )}

                        <Separator className="my-6" />

                        {/* PACKAGE */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                                        <Package className="h-3.5 w-3.5 text-primary" />
                                    </div>
                                    <h3 className="text-sm font-semibold">
                                        Client Package <span className="text-red-500">*</span>
                                    </h3>
                                </div>
                                {hasClient && !showAddPackage && packages.length > 0 && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        className="h-7 text-xs"
                                        onClick={() => {
                                            setShowAddPackage(true)
                                            // clear any selected existing package when creating a new one
                                            setField("client_package_id", null)
                                        }}
                                    >
                                        + New Package
                                    </Button>
                                )}
                            </div>

                            {!hasClient ? (
                                <p className="rounded-md border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
                                    Select a client to view their packages
                                </p>
                            ) : showAddPackage ? (
                                /* Inline new-package form */
                                <div className="rounded-lg border p-4">
                                    <div className="mb-3 flex items-center justify-between">
                                        <p className="text-xs font-semibold text-foreground">
                                            New Package (one-time payment)
                                        </p>
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="ghost"
                                            className="h-6 w-6"
                                            onClick={() => {
                                                setShowAddPackage(false)
                                                setNewPackage({ service_package_id: null, service_start_date: "" })
                                            }}
                                            aria-label="Cancel adding package"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                    <NewPackageForm
                                        value={newPackage}
                                        onChange={setNewPackage}
                                        errors={errors}
                                    />
                                </div>
                            ) : packages.length === 0 ? (
                                <div className="rounded-md border border-dashed p-3 text-center">
                                    <AlertCircle className="mx-auto mb-1.5 h-4 w-4 text-amber-500" />
                                    <p className="text-xs text-muted-foreground">
                                        No active packages for this client.
                                    </p>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="mt-2 h-7 text-xs"
                                        onClick={() => setShowAddPackage(true)}
                                    >
                                        Add a package
                                    </Button>
                                </div>
                            ) : (
                                <Select
                                    value={form.client_package_id ?? null}
                                    onValueChange={(v) => {
                                        setField("client_package_id", v ?? null)   // v is number | null
                                        setShowAddPackage(false)
                                        setNewPackage({ service_package_id: null, service_start_date: "" })
                                    }}
                                >
                                    <SelectTrigger className="h-10 w-full">
                                        <SelectValue placeholder="Select a client package">
                                            {(() => {
                                                const selected = packages.find(
                                                    (p) => p.id === form.client_package_id,  
                                                )
                                                if (!selected) return null
                                                return `${selected.service_package?.name ?? "Package"} — Qty ${selected.quantity}`
                                            })()}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {packages.map((p) => (
                                            <SelectItem key={p.id} value={p.id}>        {/* 👈 number, not String(p.id) */}
                                                {p.service_package?.name ?? "Package"} — Qty {p.quantity}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}

                            {errors.client_package_id && !showAddPackage && (
                                <p className="text-xs text-destructive">{errors.client_package_id}</p>
                            )}
                        </div>
                    </aside>

                    {/* ---------- RIGHT: Deceased + Funeral ---------- */}
                    <section className="flex min-w-0 flex-1 flex-col overflow-y-auto p-6">
                        <div className="space-y-6">
                            {/* DECEASED PROFILE */}
                            <div>
                                <div className="mb-3 flex items-center gap-2">
                                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                                        <User className="h-3.5 w-3.5 text-primary" />
                                    </div>
                                    <h3 className="text-sm font-semibold">
                                        Deceased Information
                                    </h3>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <FieldLabel required>First Name</FieldLabel>
                                        <Input
                                            placeholder="e.g. Juan"
                                            value={form.f_name}
                                            onChange={(e) =>
                                                setField("f_name", e.target.value)
                                            }
                                        />
                                        {errors.f_name && (
                                            <p className="text-xs text-destructive">
                                                {errors.f_name}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel required>Last Name</FieldLabel>
                                        <Input
                                            placeholder="e.g. Dela Cruz"
                                            value={form.l_name}
                                            onChange={(e) =>
                                                setField("l_name", e.target.value)
                                            }
                                        />
                                        {errors.l_name && (
                                            <p className="text-xs text-destructive">
                                                {errors.l_name}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel optional>Middle Name</FieldLabel>
                                        <Input
                                            placeholder="e.g. Santos"
                                            value={form.m_name ?? ""}
                                            onChange={(e) =>
                                                setField("m_name", e.target.value)
                                            }
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel required>Sex</FieldLabel>
                                        <Select
                                            value={form.sex}
                                            onValueChange={(v) =>
                                                setField(
                                                    "sex",
                                                    v as "male" | "female",
                                                )
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select sex" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="male">
                                                    Male
                                                </SelectItem>
                                                <SelectItem value="female">
                                                    Female
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                        {errors.sex && (
                                            <p className="text-xs text-destructive">
                                                {errors.sex}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel required>Date of Birth</FieldLabel>
                                        <Input
                                            type="date"
                                            value={form.dob}
                                            onChange={(e) =>
                                                setField("dob", e.target.value)
                                            }
                                        />
                                        {errors.dob && (
                                            <p className="text-xs text-destructive">
                                                {errors.dob}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel optional>Civil Status</FieldLabel>
                                        <Select
                                            value={form.civil_status ?? "single"}
                                            onValueChange={(v) =>
                                                setField(
                                                    "civil_status",
                                                    v as typeof form.civil_status,
                                                )
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select civil status" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="single">
                                                    Single
                                                </SelectItem>
                                                <SelectItem value="married">
                                                    Married
                                                </SelectItem>
                                                <SelectItem value="widow">
                                                    Widow
                                                </SelectItem>
                                                <SelectItem value="separated">
                                                    Separated
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel optional>Place of Death</FieldLabel>
                                        <Input
                                            placeholder="e.g. Manila"
                                            value={form.place_of_death ?? ""}
                                            onChange={(e) =>
                                                setField(
                                                    "place_of_death",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel optional>Religion</FieldLabel>
                                        <Input
                                            placeholder="e.g. Roman Catholic"
                                            value={form.religion ?? ""}
                                            onChange={(e) =>
                                                setField("religion", e.target.value)
                                            }
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel optional>Nationality</FieldLabel>
                                        <Input
                                            placeholder="e.g. Filipino"
                                            value={form.nationality ?? ""}
                                            onChange={(e) =>
                                                setField(
                                                    "nationality",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel optional>Occupation</FieldLabel>
                                        <Input
                                            placeholder="e.g. Engineer"
                                            value={form.occupation ?? ""}
                                            onChange={(e) =>
                                                setField(
                                                    "occupation",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel optional>Father's Name</FieldLabel>
                                        <Input
                                            placeholder="e.g. Robert Dela Cruz"
                                            value={form.name_of_father ?? ""}
                                            onChange={(e) =>
                                                setField(
                                                    "name_of_father",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel optional>Mother's Maiden Name</FieldLabel>
                                        <Input
                                            placeholder="e.g. Maria Santos"
                                            value={form.mother_maid_name ?? ""}
                                            onChange={(e) =>
                                                setField(
                                                    "mother_maid_name",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>

                                    <div className="space-y-2 col-span-2">
                                        <FieldLabel optional>Relationship to Client</FieldLabel>
                                        <Input
                                            placeholder="e.g. Father, Mother, Spouse"
                                            value={form.relationship ?? ""}
                                            onChange={(e) =>
                                                setField(
                                                    "relationship",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            {/* FUNERAL CASE */}
                            <div>
                                <div className="mb-3 flex items-center gap-2">
                                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                                        <Package className="h-3.5 w-3.5 text-primary" />
                                    </div>
                                    <h3 className="text-sm font-semibold">
                                        Interment Details
                                    </h3>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <FieldLabel required>Interment Type</FieldLabel>
                                        <Select
                                            value={form.interment_type}
                                            onValueChange={(v) =>
                                                setField(
                                                    "interment_type",
                                                    v as "burial" | "cremation",
                                                )
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select interment type" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="burial">
                                                    Burial
                                                </SelectItem>
                                                <SelectItem value="cremation">
                                                    Cremation
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                        {errors.interment_type && (
                                            <p className="text-xs text-destructive">
                                                {errors.interment_type}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel optional>Interment Date</FieldLabel>
                                        <Input
                                            type="date"
                                            value={form.interment_date ?? ""}
                                            onChange={(e) =>
                                                setField(
                                                    "interment_date",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {errors.interment_date && (
                                            <p className="text-xs text-destructive">
                                                {errors.interment_date}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel optional>Interment Time</FieldLabel>
                                        <Input
                                            type="time"
                                            value={form.interment_time ?? ""}
                                            onChange={(e) =>
                                                setField(
                                                    "interment_time",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {errors.interment_time && (
                                            <p className="text-xs text-destructive">
                                                {errors.interment_time}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <FieldLabel optional>Interment Place</FieldLabel>
                                        <Input
                                            placeholder="e.g. Manila Memorial Park"
                                            value={form.interment_place ?? ""}
                                            onChange={(e) =>
                                                setField(
                                                    "interment_place",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {errors.interment_place && (
                                            <p className="text-xs text-destructive">
                                                {errors.interment_place}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                </form>

                {/* ============================================================
                 * FOOTER
                 * ============================================================ */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-t bg-background/95 px-6 py-4 backdrop-blur">
                    <p className="hidden text-xs text-muted-foreground sm:block">
                        {hasClient && hasPackage
                            ? "Ready to create"
                            : "Complete the highlighted steps to continue"}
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