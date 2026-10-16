import { useEffect, useState } from "react"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import {
    BadgeCheck,
    CalendarDays,
    Download,
    FileText,
    Link2,
    Loader2,
    MapPin,
    Phone,
    StickyNote,
    Upload,
    User,
    UserPlus,
} from "lucide-react"

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import ClientPicker from "@/components/case/create/ClientPicker"
import {
    downloadCertificate,
    linkDeceasedToClient,
    markCertificateReceived,
    uploadCertificate,
} from "@/services/bodyRetrieval.service"
import { fetchClients } from "@/services/plan.service"
import type { BodyRetrievalRecord } from "@/types/bodyRetrieval.type"
import type { Client } from "@/types/plan.type"

interface Props {
    open: boolean
    onClose: () => void
    record: BodyRetrievalRecord | null
    clients?: Client[]
    onUpdated?: (record: BodyRetrievalRecord) => void
}

const formatDate = (value?: string | null) => {
    if (!value) return "—"
    const d = new Date(value)
    if (isNaN(d.getTime())) return "—"
    return d.toLocaleDateString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
    })
}

const formatDateTime = (value?: string | null) => {
    if (!value) return "—"
    const d = new Date(value)
    if (isNaN(d.getTime())) return "—"
    return d.toLocaleString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
    })
}

const capitalize = (s?: string | null) =>
    s ? s.charAt(0).toUpperCase() + s.slice(1) : "—"

const Field = ({
    label,
    value,
}: {
    label: string
    value?: string | number | null
}) => (
    <div className="flex min-w-0 flex-col gap-1">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {label}
        </span>
        <span className="truncate text-sm text-foreground" title={String(value ?? "")}>
            {value || "—"}
        </span>
    </div>
)

const ViewBodyRetrievalModal = ({
    open,
    onClose,
    record,
    clients: clientsProp = [],
    onUpdated,
}: Props) => {
    const [downloading, setDownloading] = useState(false)
    const [marking, setMarking] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [showLink, setShowLink] = useState(false)
    const [linking, setLinking] = useState(false)

    const [clients, setClients] = useState<Client[]>(clientsProp)
    const [loadingClients, setLoadingClients] = useState(false)

    useEffect(() => {
        if (open) setShowLink(false)
    }, [open, record?.id])

    useEffect(() => {
        if (!open || !showLink || clientsProp.length > 0 || clients.length > 0) return
        let cancelled = false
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
        return () => {
            cancelled = true
        }
    }, [open, showLink, clientsProp.length, clients.length])

    if (!record) return null

    const profile = record.deceased_profile
    const driver = record.driver
    const linkedClient = profile?.client
    const creator = record.created_by_employee

    const deceasedName = profile
        ? `${profile.f_name} ${profile.l_name}`
        : "Unknown deceased"

    const handleDownload = async () => {
        setDownloading(true)
        try {
            const blob = await downloadCertificate(record.id)
            const url = URL.createObjectURL(blob)
            const a = document.createElement("a")
            a.href = url
            a.download = `${deceasedName} - Death Certificate`
            document.body.appendChild(a)
            a.click()
            a.remove()
            URL.revokeObjectURL(url)
        } catch {
            toast.error("Failed to download death certificate")
        } finally {
            setDownloading(false)
        }
    }

    const handleMarkReceived = async () => {
        setMarking(true)
        try {
            const result = await markCertificateReceived(record.id)
            toast.success(result.message || "Certificate marked as received")
            onUpdated?.(result.data)
        } catch {
            toast.error("Failed to update certificate status")
        } finally {
            setMarking(false)
        }
    }

    const handleUpload = async (file: File) => {
        if (file.size > 2 * 1024 * 1024) {
            toast.error("The death certificate must not be larger than 2 MB.")
            return
        }
        setUploading(true)
        try {
            const result = await uploadCertificate(record.id, file)
            toast.success(result.message || "Death certificate uploaded")
            onUpdated?.(result.data)
        } catch (error) {
            const axiosError = error as AxiosError<{
                message?: string
                errors?: Record<string, string[]>
            }>
            toast.error(
                axiosError.response?.data?.errors?.death_certificate?.[0] ??
                    axiosError.response?.data?.message ??
                    "Failed to upload death certificate",
            )
        } finally {
            setUploading(false)
        }
    }

    const handleLinkClient = async (clientId: string) => {
        setLinking(true)
        try {
            const result = await linkDeceasedToClient(record.id, clientId)
            toast.success(result.message || "Deceased linked to client")
            onUpdated?.(result.data)
            setShowLink(false)
        } catch {
            toast.error("Failed to link client")
        } finally {
            setLinking(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-w-3xl! max-h-[92vh] flex flex-col overflow-hidden p-0">
                <DialogHeader className="border-b px-6 py-4">
                    <DialogTitle className="flex items-center gap-2">
                        <User className="h-4 w-4 text-primary" />
                        {deceasedName}
                    </DialogTitle>
                    <DialogDescription>
                        Recorded {formatDateTime(record.created_at)}
                        {creator
                            ? ` by ${creator.f_name} ${creator.l_name}`
                            : ""}
                    </DialogDescription>
                </DialogHeader>

                <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
                    {/* ---------- Status row ---------- */}
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge
                            variant={
                                record.death_certificate_received
                                    ? "default"
                                    : "secondary"
                            }
                        >
                            {record.death_certificate_received
                                ? "Certificate received"
                                : "Certificate pending"}
                        </Badge>
                        <Badge
                            variant={linkedClient ? "default" : "secondary"}
                        >
                            {linkedClient
                                ? `Linked: ${linkedClient.f_name} ${linkedClient.l_name}`
                                : "No linked client"}
                        </Badge>
                    </div>

                    {/* ---------- Deceased ---------- */}
                    <section>
                        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                            <User className="h-4 w-4 text-primary" />
                            Deceased Profile
                        </h3>
                        <div className="grid grid-cols-2 gap-4 rounded-lg border bg-card p-4 sm:grid-cols-3">
                            <Field label="First Name" value={profile?.f_name} />
                            <Field label="Last Name" value={profile?.l_name} />
                            <Field label="Middle Name" value={profile?.m_name} />
                            <Field
                                label="Sex"
                                value={capitalize(profile?.sex)}
                            />
                            <Field
                                label="Date of Birth"
                                value={formatDate(profile?.dob)}
                            />
                            <Field
                                label="Civil Status"
                                value={capitalize(profile?.civil_status)}
                            />
                            <Field
                                label="Place of Death"
                                value={profile?.place_of_death}
                            />
                            <Field label="Religion" value={profile?.religion} />
                            <Field
                                label="Nationality"
                                value={profile?.nationality}
                            />
                            <Field
                                label="Occupation"
                                value={profile?.occupation}
                            />
                            <Field
                                label="Father's Name"
                                value={profile?.name_of_father}
                            />
                            <Field
                                label="Mother's Maiden Name"
                                value={profile?.mother_maid_name}
                            />
                            <Field
                                label="Relationship to Client"
                                value={profile?.relationship}
                            />
                            <Field
                                label="Informant"
                                value={profile?.informant_name}
                            />
                            <Field
                                label="Informant Phone"
                                value={profile?.phone_number}
                            />
                        </div>
                    </section>

                    <Separator />

                    {/* ---------- Retrieval ---------- */}
                    <section>
                        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                            <MapPin className="h-4 w-4 text-primary" />
                            Retrieval Details
                        </h3>
                        <div className="grid grid-cols-2 gap-4 rounded-lg border bg-card p-4 sm:grid-cols-3">
                            <Field
                                label="Hospital / Morgue"
                                value={record.hospital_or_morgue}
                            />
                            <Field
                                label="Driver"
                                value={
                                    driver
                                        ? `${driver.f_name} ${driver.l_name}`
                                        : "—"
                                }
                            />
                            <Field
                                label="Driver Contact"
                                value={driver?.contact_number}
                            />
                            <Field
                                label="Retrieved At"
                                value={formatDateTime(record.retrieved_at)}
                            />
                            <Field
                                label="Arrived At"
                                value={formatDateTime(record.arrived_at)}
                            />
                        </div>

                        {record.notes && (
                            <div className="mt-3 flex items-start gap-2 rounded-lg border bg-card p-3">
                                <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                                <div className="min-w-0">
                                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                        Notes
                                    </span>
                                    <p className="whitespace-pre-wrap text-sm">
                                        {record.notes}
                                    </p>
                                </div>
                            </div>
                        )}
                    </section>

                    <Separator />

                    {/* ---------- Certificate ---------- */}
                    <section className="space-y-3">
                        <h3 className="flex items-center gap-2 text-sm font-semibold">
                            <FileText className="h-4 w-4 text-primary" />
                            Death Certificate
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card px-4 py-3">
                            {record.has_certificate ? (
                                <>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={handleDownload}
                                        disabled={downloading}
                                    >
                                        {downloading ? (
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        ) : (
                                            <Download className="mr-2 h-4 w-4" />
                                        )}
                                        Download
                                    </Button>
                                    {!record.death_certificate_received && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={handleMarkReceived}
                                            disabled={marking}
                                        >
                                            {marking ? (
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            ) : (
                                                <BadgeCheck className="mr-2 h-4 w-4" />
                                            )}
                                            Mark as Received
                                        </Button>
                                    )}
                                    {record.death_certificate_received && (
                                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                            <CalendarDays className="h-3.5 w-3.5" />
                                            Received{" "}
                                            {formatDateTime(
                                                record.death_certificate_received_at,
                                            )}
                                        </span>
                                    )}
                                </>
                            ) : (
                                <span className="text-sm text-muted-foreground">
                                    No certificate uploaded.
                                </span>
                            )}

                            <label
                                className={cn(
                                    buttonVariants({
                                        variant: "outline",
                                        size: "sm",
                                    }),
                                    "ml-auto cursor-pointer",
                                    uploading && "pointer-events-none opacity-50",
                                )}
                            >
                                {uploading ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <Upload className="mr-2 h-4 w-4" />
                                )}
                                {record.has_certificate
                                    ? "Replace"
                                    : "Upload Certificate"}
                                <input
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    className="hidden"
                                    disabled={uploading}
                                    onChange={(e) => {
                                        const file =
                                            e.target.files?.[0] ?? null
                                        e.target.value = ""
                                        if (file) void handleUpload(file)
                                    }}
                                />
                            </label>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            PDF, JPG or PNG — up to 2 MB.
                        </p>
                    </section>

                    <Separator />

                    {/* ---------- Client link ---------- */}
                    <section className="space-y-3">
                        <h3 className="flex items-center gap-2 text-sm font-semibold">
                            <Link2 className="h-4 w-4 text-primary" />
                            Client Association
                        </h3>

                        {linkedClient ? (
                            <div className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3">
                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                                    <User className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold">
                                        {linkedClient.f_name}{" "}
                                        {linkedClient.l_name}
                                    </p>
                                    <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                                        <Phone className="h-3 w-3" />
                                        {linkedClient.contact_number ??
                                            linkedClient.email ??
                                            "No contact"}
                                    </p>
                                </div>
                            </div>
                        ) : showLink ? (
                            <div className="rounded-lg border bg-card p-4">
                                <ClientPicker
                                    lockedClientId={null}
                                    clients={clients}
                                    selectedClientId={null}
                                    onSelect={handleLinkClient}
                                    loading={loadingClients || linking}
                                    label="Select Client"
                                    required={false}
                                />
                            </div>
                        ) : (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setShowLink(true)}
                            >
                                <UserPlus className="mr-2 h-4 w-4" />
                                Link to Existing Client
                            </Button>
                        )}
                    </section>
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default ViewBodyRetrievalModal
