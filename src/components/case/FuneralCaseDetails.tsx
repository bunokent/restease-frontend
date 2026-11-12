import { useEffect, useState } from "react"
import { Link, useNavigate, useRevalidator, useLoaderData } from "react-router-dom"
import type { LoaderFunctionArgs } from "react-router-dom"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import {
    Ambulance,
    Archive,
    Box,
    Calendar,
    CalendarDays,
    CheckCircle2,
    Clock,
    Flame,
    MapPin,
    Palette,
    Pencil,
    Phone,
    Ruler,
    User,
    Users,
    Wallet,
    AlertTriangle,
    ArrowLeft,
    RefreshCw,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { formatPersonName } from "@/lib/name_formatter"

import type {
    AdditionalExpense,
    FuneralCase,
    ApproveFuneralCasePayload,
    DeceasedProfile,
} from "@/types/case.type"
import type { Casket, Client } from "@/types/plan.type"
import { approveFuneralCase, fetchCaseById } from "@/services/case.service"
import AdditionalExpensesCard from "@/components/case/AdditionalExpensesCard"
import ApproveCaseDialog from "@/components/case/ApproveCaseDialog"
import EditDeceasedProfileDialog from "@/components/case/EditDeceasedProfileDialog"
import UpdateCaseCasketDialog from "@/components/case/UpdateCaseCasketDialog"
import { useAuth } from "@/contexts/AuthContext"

/* ============================================================
 * LOADER
 * ============================================================ */

export const caseDetailLoader = async ({ params }: LoaderFunctionArgs) => {
    if (!params.id) {
        throw new Response("Not Found", { status: 404 })
    }

    try {
        const funeralCase = await fetchCaseById(params.id)
        return { funeralCase }
    } catch (error) {
        console.error("Failed to load case:", error)
        throw new Error("Failed to load case")
    }
}

/* ============================================================
 * HELPERS (same as modal — copy them over)
 * ============================================================ */

const capitalize = (s?: string | null) =>
    s ? s.charAt(0).toUpperCase() + s.slice(1) : "—"

const humanize = (v?: string | null) =>
    v ? v.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "—"

const formatDate = (value?: string | null) => {
    if (!value) return "—"
    const d = new Date(value)
    if (isNaN(d.getTime())) return value
    return d.toLocaleDateString(undefined, {
        year: "numeric", month: "short", day: "numeric",
    })
}

const formatTime = (value?: string | null) => {
    if (!value) return "—"
    if (/\b(AM|PM)\b/i.test(value)) return value
    const [hStr, mStr] = value.split(":")
    const h = Number(hStr)
    if (isNaN(h)) return value
    const meridiem = h >= 12 ? "PM" : "AM"
    const h12 = h % 12 === 0 ? 12 : h % 12
    return `${h12}:${mStr?.slice(0, 2) ?? "00"} ${meridiem}`
}

const formatCurrency = (v?: number | string | null) => {
    if (v === null || v === undefined || v === "") return "—"
    const n = typeof v === "string" ? Number(v.replace(/,/g, "")) : v
    if (isNaN(n)) return String(v)
    return new Intl.NumberFormat("en-PH", {
        style: "currency", currency: "PHP", minimumFractionDigits: 2,
    }).format(n)
}

/** Parse an API price (e.g. "20,000.00") into a number. */
const toMoney = (v?: number | string | null): number => {
    if (v === null || v === undefined || v === "") return 0
    const n = typeof v === "string" ? Number(String(v).replace(/,/g, "")) : v
    return isNaN(n) ? 0 : n
}

const statusVariant = (status?: string): "default" | "secondary" | "destructive" | "outline" => {
    switch ((status || "").toLowerCase()) {
        case "completed": case "active": case "fully_paid": case "approved": return "default"
        case "ongoing": case "partial": case "in_progress": return "secondary"
        case "pending": return "outline"
        case "overdue": case "declined": case "cancelled": return "destructive"
        default: return "outline"
    }
}

const statusDot = (status?: string) => {
    switch ((status || "").toLowerCase()) {
        case "completed": case "approved": case "fully_paid": return "bg-emerald-500"
        case "ongoing": return "bg-blue-500"
        case "pending": return "bg-amber-500"
        case "declined": case "cancelled": case "overdue": return "bg-red-500"
        default: return "bg-muted-foreground"
    }
}

const getInitials = (first?: string | null, last?: string | null) => {
    const f = (first || "").trim().charAt(0)
    const l = (last || "").trim().charAt(0)
    return `${f}${l}`.toUpperCase() || "?"
}

/* ---------- Plan-holder matching ----------
 *
 * A deceased profile is always attached to the plan-holder client who
 * owns the package the case was filed against (`client_id` is set when
 * the case is created). To decide whose name links to that client, the
 * view mirrors the backend's own `isSamePerson` check: the deceased is
 * the plan holder when their normalized first/last names line up with
 * the client's (and the dates of birth agree whenever both sides carry
 * one). Otherwise the informant is the plan holder when their
 * free-text name covers the client's first/last name tokens.
 */

const normalizeName = (value?: string | null) =>
    (value ?? "").toLowerCase().replace(/,/g, " ").replace(/\s+/g, " ").trim()

const sameName = (a?: string | null, b?: string | null): boolean => {
    const na = normalizeName(a)
    const nb = normalizeName(b)
    return na !== "" && na === nb
}

/** Dates only disprove a match when both sides carry one (as backend). */
const sameDate = (a?: string | null, b?: string | null): boolean => {
    if (!a || !b) return true
    const da = new Date(a)
    const db = new Date(b)
    if (isNaN(da.getTime()) || isNaN(db.getTime())) return true
    return da.toDateString() === db.toDateString()
}

/** True when the deceased profile is the plan-holder client themselves. */
const deceasedIsPlanHolder = (
    profile?: DeceasedProfile | null,
    client?: Client | null,
): boolean => {
    if (!profile || !client) return false
    return (
        sameName(profile.f_name, client.f_name) &&
        sameName(profile.l_name, client.l_name) &&
        sameDate(profile.dob, client.dob)
    )
}

/**
 * True when the informant is the plan-holder client. The informant name
 * is a single free-text string (e.g. "Maria Dela Cruz"), so the check
 * is token-based and order-insensitive: every part of the client's
 * first/last name has to appear in the informant's name.
 */
const informantIsPlanHolder = (
    informantName?: string | null,
    client?: Client | null,
): boolean => {
    if (!informantName || !client) return false
    const tokens = (value?: string | null) =>
        normalizeName(value).split(" ").filter(Boolean)
    const informantTokens = tokens(informantName)
    const clientTokens = tokens(`${client.f_name ?? ""} ${client.l_name ?? ""}`)
    if (informantTokens.length === 0 || clientTokens.length === 0) return false
    return clientTokens.every((token) => informantTokens.includes(token))
}

/* ---------- Subcomponents (unchanged) ---------- */

const Section = ({ icon: Icon, title, action, children }: {
    icon: React.ElementType; title: string; action?: React.ReactNode; children: React.ReactNode
}) => (
    <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                    <Icon className="h-3.5 w-3.5 text-primary" />
                </div>
                <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
            </div>
            {action}
        </div>
        {children}
    </section>
)

const Field = ({ label, value, icon: Icon }: {
    label: string; value?: React.ReactNode; icon?: React.ElementType
}) => (
    <div className="flex min-w-0 flex-col gap-1">
        <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {Icon && <Icon className="h-3 w-3" />}
            {label}
        </span>
        <span
            className="truncate text-sm text-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline-offset-2 hover:[&_a]:underline"
            title={
                typeof value === "string" || typeof value === "number"
                    ? String(value ?? "")
                    : undefined
            }
        >
            {value || "—"}
        </span>
    </div>
)

const StatCard = ({ label, value, valueClassName, hint }: {
    label: string; value: React.ReactNode; valueClassName?: string; hint?: string
}) => (
    <div className="rounded-lg border bg-card p-3">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className={cn("mt-1 text-base font-semibold tabular-nums", valueClassName)}>{value}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
)

const InfoRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="flex items-center justify-between gap-3 py-2.5">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-right text-sm font-medium tabular-nums">{value}</span>
    </div>
)

const CasketCard = ({ casket }: { casket: Casket }) => (
    <div className="rounded-lg border bg-muted/30 p-4">
        <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <Box className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <p className="truncate text-sm font-semibold" title={casket.type}>{casket.type}</p>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2">
                        <Palette className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <div>
                            <p className="text-xs text-muted-foreground">Color</p>
                            <p className="font-medium">{casket.color}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Ruler className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <div>
                            <p className="text-xs text-muted-foreground">Size</p>
                            <p className="font-medium">{casket.size}</p>
                        </div>
                    </div>
                </div>
            </div>
            <div className="shrink-0 text-right">
                <p className="text-xs text-muted-foreground">Casket Price</p>
                <p className="text-base font-semibold tabular-nums">{formatCurrency(casket.price)}</p>
            </div>
        </div>
    </div>
)

const ProgressRing = ({ value, size = 92, stroke = 8, tone = "primary" }: {
    value: number; size?: number; stroke?: number; tone?: "primary" | "emerald"
}) => {
    const r = (size - stroke) / 2
    const c = 2 * Math.PI * r
    const offset = c - (Math.min(Math.max(value, 0), 100) / 100) * c
    const color = tone === "emerald" ? "stroke-emerald-500" : "stroke-primary"
    return (
        <div className="relative" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
                <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="fill-none stroke-muted" />
                <circle
                    cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke}
                    strokeLinecap="round" strokeDasharray={c} strokeDashoffset={offset}
                    className={cn("fill-none transition-all duration-500", color)}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-semibold tabular-nums">{Math.round(value)}%</span>
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Paid</span>
            </div>
        </div>
    )
}

/* ============================================================
 * PAGE
 * ============================================================ */

const FuneralCaseDetails = () => {
    const navigate = useNavigate()
    const { revalidate } = useRevalidator()
    const { user } = useAuth()

    const loaded = useLoaderData() as { funeralCase: FuneralCase }
    const [funeralCase, setFuneralCase] = useState<FuneralCase>(loaded.funeralCase)

    useEffect(() => {
        setFuneralCase(loaded.funeralCase)
    }, [loaded.funeralCase])

    const [approveOpen, setApproveOpen] = useState(false)
    const [approving, setApproving] = useState(false)
    const [editOpen, setEditOpen] = useState(false)
    const [updateCasketOpen, setUpdateCasketOpen] = useState(false)

    /**
     * Case expenses, reported by the AdditionalExpensesCard below. Null until
     * the card has loaded them. Feeds the cremation-expense gate on the
     * approve dialog — it unblocks as soon as a cremation expense is
     * recorded, without leaving the page.
     */
    const [expenses, setExpenses] = useState<AdditionalExpense[] | null>(null)

    const isAdmin = user?.active_role === "admin"
    
    const role = user?.active_role ?? "admin"

    const handleApprove = async (payload: ApproveFuneralCasePayload) => {
        if (!funeralCase) return
        setApproving(true)
        try {
            const result = await approveFuneralCase(funeralCase.id, payload)
            if (result) {
                toast.success(result.message || "Case approved successfully")
                setApproveOpen(false)
                setFuneralCase(result.data)
                revalidate()
            } else {
                toast.error("Failed to approve case")
            }
        } catch (error) {
            const axiosError = error as AxiosError<{ message?: string; errors?: Record<string, string[]> }>

            // Casket-out-of-stock is surfaced as a visible warning below and
            // the approve button is disabled, so the backend 422 should not
            // normally fire. Log unexpected errors instead of toasting.
            console.error("Failed to approve case:", axiosError)
        } finally {
            setApproving(false)
        }
    }

    const handleSaved = (updated: FuneralCase) => {
        setFuneralCase(updated)
        revalidate()
    }

    if (!funeralCase) return null

    const profile = funeralCase.deceased_profile
    const retrieval = funeralCase.body_retrieval_record
    const fullName = formatPersonName(profile) || "Unnamed"
    const status = funeralCase.status || "pending"
    const initials = getInitials(profile?.f_name, profile?.l_name)

    const clientPackage = funeralCase.client_package
    const servicePackage = clientPackage?.service_package
    const pkgDetail = clientPackage?.details?.[0]
    const casket = clientPackage?.casket ?? servicePackage?.casket

    const casketOutOfStock = Boolean(casket && (casket.stock ?? 0) < 1)

    /* ---------- Cross-links ----------
     *
     * The plan-holder client behind this case, the client page their name
     * links to (deceased as plan holder, or informant as plan holder),
     * and the service package page the package name links to.
     */
    const client = profile?.client ?? null
    const clientPath = client ? `/${role}/clients/${client.id}` : null
    const deceasedIsHolder = deceasedIsPlanHolder(profile, client)
    const informantIsHolder = !deceasedIsHolder && informantIsPlanHolder(profile?.informant_name, client)
    const servicePackagePath = servicePackage?.id
        ? `/${role}/service-packages/${servicePackage.id}`
        : null

    // Casket swap visibility: the casket included in the service package
    // vs. the casket this client package currently carries.
    const originalCasket = servicePackage?.casket ?? null
    const carriedCasket = clientPackage?.casket ?? null
    const hasCasketSwap = Boolean(
      carriedCasket && originalCasket && carriedCasket.id !== originalCasket.id,
    )

    const projectedSwapTotal = hasCasketSwap
      ? toMoney(servicePackage?.price) -
        toMoney(originalCasket?.price) +
        toMoney(carriedCasket?.price)
      : null

    /*
     * The package detail is what the client actually owes. A re-priced
     * swap (casket upgrade at filing or through the plan editor) matches
     * the casket-price projection, so the breakdown below may explain it.
     * A stock-fix replacement keeps the old price, so the projection must
     * not be presented as the package total.
     */
    const detailTotal = pkgDetail ? toMoney(pkgDetail.total_amount) : null
    const casketSwapRepriced =
      projectedSwapTotal !== null &&
      detailTotal !== null &&
      Math.abs(detailTotal - projectedSwapTotal) < 0.01
    const casketSwapUnpriced =
      hasCasketSwap &&
      projectedSwapTotal !== null &&
      detailTotal !== null &&
      !casketSwapRepriced

    const inclusions = servicePackage?.inclusions ?? []

    const paymentProgress = Math.min(Math.max(pkgDetail?.payment_progress ?? 0, 0), 100)
    const isFullyPaid = pkgDetail?.payment_status === "fully_paid"

    const IntermentIcon = funeralCase.interment_type === "cremation" ? Flame : Archive
    const canApprove = status.toLowerCase() === "pending"

    return (
        <div className="h-full overflow-y-auto">
            {/* ============================================================
             * HERO HEADER
             * ============================================================ */}
            <header className="border-b bg-muted/30 px-6 py-5">
                <div className="mx-auto max-w-6xl">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/${role}/cases`)}
                        className="mb-3 -ml-2 gap-1 text-xs text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Back to cases
                    </Button>

                    <div className="flex items-start justify-between gap-4">
                        <div className="flex min-w-0 items-start gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                                {initials}
                            </div>
                            <div className="min-w-0">
                                <h1 className="truncate text-lg font-semibold leading-tight">
                                    {deceasedIsHolder && clientPath ? (
                                        <Link
                                            to={clientPath}
                                            title="View plan holder (client)"
                                            className="underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                        >
                                            {fullName}
                                        </Link>
                                    ) : (
                                        fullName
                                    )}
                                </h1>
                                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                                    <span>{capitalize(profile?.sex)}</span>
                                    {profile?.dob && (
                                        <>
                                            <span aria-hidden>·</span>
                                            <span>Born {formatDate(profile.dob)}</span>
                                        </>
                                    )}
                                    <span aria-hidden>·</span>
                                    <span className="font-mono">{funeralCase.case_number}</span>
                                </div>
                            </div>
                        </div>

                        <Badge variant={statusVariant(status)} className="shrink-0 gap-1.5 text-xs capitalize">
                            <span className={cn("h-1.5 w-1.5 rounded-full", statusDot(status))} />
                            {status}
                        </Badge>
                    </div>
                </div>
            </header>

            {/* ============================================================
             * BODY: split pane
             * ============================================================ */}
            <div className="mx-auto flex max-w-6xl flex-col gap-6 p-6 lg:flex-row">
                {/* -------- MAIN -------- */}
                <div className="min-w-0 flex-1 space-y-7">
                    {/* Interment */}
                    <Section icon={IntermentIcon} title="Interment Details">
                        <div className="grid grid-cols-2 gap-4 rounded-lg border bg-card p-4 sm:grid-cols-4">
                            <Field label="Address" value={funeralCase.address} icon={MapPin} />
                            <Field label="Date" value={formatDate(funeralCase.interment_date)} icon={CalendarDays} />
                            <Field label="Time" value={formatTime(funeralCase.interment_time)} icon={Clock} />
                            <Field label="Place" value={funeralCase.interment_place} icon={MapPin} />
                            <Field label="Type" value={capitalize(funeralCase.interment_type)} />
                        </div>
                    </Section>

                    {/* Body retrieval */}
                    {retrieval && (
                        <Section
                            icon={Ambulance}
                            title="Body Retrieval"
                            action={
                                <Badge variant={retrieval.death_certificate_received ? "default" : "outline"}>
                                    {retrieval.death_certificate_received ? "Certificate received" : "No certificate"}
                                </Badge>
                            }
                        >
                            <div className="rounded-lg border bg-card p-4">
                                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                                    <Field label="Hospital / Morgue" value={retrieval.hospital_or_morgue} />
                                    <Field label="Retrieved At" value={formatDate(retrieval.retrieved_at)} />
                                    <Field label="Arrived At" value={formatDate(retrieval.arrived_at)} />
                                    <Field
                                        label="Driver"
                                        value={retrieval.driver ? `${retrieval.driver.f_name} ${retrieval.driver.l_name}`.trim() : null}
                                    />
                                    <Field
                                        label="Recorded By"
                                        value={retrieval.created_by_employee
                                            ? `${retrieval.created_by_employee.f_name} ${retrieval.created_by_employee.l_name}`.trim()
                                            : null}
                                    />
                                    <Field
                                        label="Certificate"
                                        value={retrieval.death_certificate_received_at
                                            ? formatDate(retrieval.death_certificate_received_at)
                                            : null}
                                    />
                                </div>
                                {retrieval.notes && (
                                    <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">{retrieval.notes}</p>
                                )}
                            </div>
                        </Section>
                    )}

                    {/* Deceased */}
                    <Section icon={User} title="Deceased Profile">
                        <div className="rounded-lg border bg-card p-4">
                            <div className="mb-4 border-b pb-4">
                                <Field
                                    label="Full Name"
                                    value={
                                        deceasedIsHolder && clientPath ? (
                                            <Link
                                                to={clientPath}
                                                title="View plan holder (client)"
                                            >
                                                {fullName}
                                            </Link>
                                        ) : (
                                            fullName
                                        )
                                    }
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                                <Field label="First Name" value={profile?.f_name} />
                                <Field label="Last Name" value={profile?.l_name} />
                                <Field label="Middle Name" value={profile?.m_name} />
                                <Field label="Sex" value={capitalize(profile?.sex)} />
                                <Field label="Date of Birth" value={formatDate(profile?.dob)} />
                                <Field label="Civil Status" value={capitalize(profile?.civil_status)} />
                                <Field label="Nationality" value={profile?.nationality} />
                                <Field label="Religion" value={profile?.religion} />
                                <Field label="Occupation" value={profile?.occupation} />
                                <Field label="Place of Death" value={profile?.place_of_death} />
                                <Field label="Father's Name" value={profile?.name_of_father} />
                                <Field label="Mother's Maiden Name" value={profile?.mother_maid_name} />
                            </div>
                        </div>
                    </Section>

                    {/* Informant */}
                    <Section icon={Users} title="Informant">
                        <div className="rounded-lg border bg-card p-4">
                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                                <Field
                                    label="Name"
                                    value={
                                        informantIsHolder && clientPath ? (
                                            <Link
                                                to={clientPath}
                                                title="View plan holder (client)"
                                            >
                                                {profile?.informant_name}
                                            </Link>
                                        ) : (
                                            profile?.informant_name
                                        )
                                    }
                                />
                                <Field label="Relationship" value={capitalize(profile?.relationship)} />
                                <Field label="Phone" value={profile?.phone_number} icon={Phone} />
                            </div>
                        </div>
                    </Section>

                    {/* Client Package */}
                    {clientPackage && (
                        <Section
                            icon={Box}
                            title="Client Package"
                            action={
                                <Badge variant={statusVariant(clientPackage.status)} className="capitalize">
                                    {clientPackage.status}
                                </Badge>
                            }
                        >
                            <div className="space-y-3">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <StatCard
                                        label="Package"
                                        value={
                                            servicePackagePath && servicePackage ? (
                                                <Link
                                                    to={servicePackagePath}
                                                    title="View service package"
                                                    className="text-primary underline-offset-2 hover:underline"
                                                >
                                                    {servicePackage.name}
                                                </Link>
                                            ) : (
                                                servicePackage?.name ?? "—"
                                            )
                                        }
                                    />
                                    <StatCard label="Quantity" value={clientPackage.quantity} />
                                    <StatCard label="Base Price" value={formatCurrency(servicePackage?.base_price)} />
                                </div>
                                {hasCasketSwap ? (
                                  <>
                                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                      Original / Included Casket
                                    </div>
                                    {originalCasket && (
                                      <CasketCard casket={originalCasket} />
                                    )}
                                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 mt-3">
                                      Current Casket
                                    </div>
                                    {carriedCasket && (
                                      <CasketCard casket={carriedCasket} />
                                    )}
                                    {casketSwapUnpriced && (
                                      <p className="text-xs text-muted-foreground">
                                        This casket replacement did not change
                                        the package price.
                                      </p>
                                    )}
                                  </>
                                ) : (
                                  casket && <CasketCard casket={casket} />
                                )}

                                {/* Package price breakdown */}
                                {casketSwapRepriced && projectedSwapTotal !== null && (
                                  <div className="rounded-lg border bg-muted/30 p-3 mb-1">
                                    <div className="flex items-center gap-2 mb-2">
                                      <RefreshCw className="h-3.5 w-3.5 text-amber-600" />
                                      <p className="text-xs font-semibold text-amber-800 uppercase tracking-wider">
                                        Package Price Breakdown
                                      </p>
                                    </div>
                                    <div className="space-y-1.5 text-xs">
                                      <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                          Service Package Price
                                        </span>
                                        <span className="tabular-nums">
                                          {formatCurrency(
                                            toMoney(servicePackage?.price),
                                          )}
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                          Less: Included Casket{" "}
                                          {originalCasket?.type ?? "—"}
                                        </span>
                                        <span className="tabular-nums text-amber-600 font-medium">
                                          −{" "}
                                          {formatCurrency(
                                            toMoney(originalCasket?.price),
                                          )}
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                          Plus: Current Casket{" "}
                                          {carriedCasket?.type ?? "—"}
                                        </span>
                                        <span className="tabular-nums text-emerald-600 font-medium">
                                          +{" "}
                                          {formatCurrency(
                                            toMoney(carriedCasket?.price),
                                          )}
                                        </span>
                                      </div>
                                      <Separator className="my-1.5" />
                                      <div className="flex items-center justify-between font-medium text-foreground">
                                        <span>Revised Package Total</span>
                                        <span className="tabular-nums">
                                          {formatCurrency(projectedSwapTotal)}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                )}
                            </div>
                        </Section>
                    )}

                    {/* Payment */}
                    {pkgDetail && (
                        <Section
                            icon={Wallet}
                            title="Payment"
                            action={
                                <Badge variant={statusVariant(pkgDetail.payment_status)} className="capitalize">
                                    {humanize(pkgDetail.payment_status)}
                                </Badge>
                            }
                        >
                            <div className="space-y-4">
                                <div className="rounded-lg border bg-card p-4">
                                    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-6">
                                        <ProgressRing value={paymentProgress} tone={isFullyPaid ? "emerald" : "primary"} />
                                        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
                                            <StatCard label="Total" value={formatCurrency(pkgDetail.total_amount)} />
                                            <StatCard
                                                label="Paid"
                                                value={formatCurrency(pkgDetail.total_paid ?? 0)}
                                                valueClassName="text-emerald-600 dark:text-emerald-500"
                                            />
                                            <StatCard
                                                label={isFullyPaid ? "Fully Paid" : "Remaining"}
                                                value={formatCurrency(pkgDetail.remaining_balance ?? 0)}
                                                valueClassName={isFullyPaid
                                                    ? "text-emerald-600 dark:text-emerald-500"
                                                    : "text-amber-600 dark:text-amber-500"}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <StatCard
                                        label="Per Payment"
                                        value={formatCurrency(pkgDetail.payment_amount ?? 0)}
                                        hint={humanize(pkgDetail.payment_frequency)}
                                    />
                                    <StatCard
                                        label="Installment Term"
                                        value={pkgDetail.installment_term
                                            ? `${pkgDetail.installment_term} ${pkgDetail.installment_term === 1 ? "Year" : "Years"}`
                                            : "—"}
                                    />
                                    <StatCard
                                        label="Service Status"
                                        value={
                                            <Badge variant={statusVariant(pkgDetail.service_status)} className="capitalize">
                                                {humanize(pkgDetail.service_status)}
                                            </Badge>
                                        }
                                    />
                                </div>
                            </div>
                        </Section>
                    )}

                    {/* Additional expenses */}
                    <AdditionalExpensesCard
                        caseId={funeralCase.id}
                        onExpensesChange={setExpenses}
                    />

                    {/* Schedule */}
                    {pkgDetail && (
                        <Section icon={Calendar} title="Schedule">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="rounded-lg border bg-card px-4">
                                    <InfoRow label="Payment Start" value={formatDate(pkgDetail.payment_start_date)} />
                                    <Separator />
                                    <InfoRow label="Payment End" value={formatDate(pkgDetail.payment_end_date)} />
                                </div>
                                <div className="rounded-lg border bg-card px-4">
                                    <InfoRow label="Service Start" value={formatDate(pkgDetail.service_start_date)} />
                                    <Separator />
                                    <InfoRow label="Service End" value={formatDate(pkgDetail.service_end_date)} />
                                </div>
                            </div>
                        </Section>
                    )}

                    {/* Inclusions */}
                    {inclusions.length > 0 && (
                        <Section icon={CheckCircle2} title={`Inclusions (${inclusions.length})`}>
                            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {inclusions.map((inclusion) => (
                                    <li key={inclusion.id} className="flex items-start gap-2 rounded-lg border bg-card p-3">
                                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-500" />
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium">{inclusion.name}</p>
                                            {inclusion.description && (
                                                <p className="mt-0.5 text-xs text-muted-foreground">{inclusion.description}</p>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </Section>
                    )}
                </div>

                {/* -------- SIDEBAR -------- */}
                <aside className="w-full shrink-0 space-y-4 lg:sticky lg:top-6 lg:h-fit lg:w-72">
                    <div className="space-y-4 rounded-lg border bg-card p-5">
                        <div>
                            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Case Number</p>
                            <p className="mt-1 font-mono text-sm">{funeralCase.case_number}</p>
                        </div>

                        <Separator />

                        <div>
                            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Status</p>
                            <Badge variant={statusVariant(status)} className="mt-1.5 gap-1.5 capitalize">
                                <span className={cn("h-1.5 w-1.5 rounded-full", statusDot(status))} />
                                {status}
                            </Badge>
                        </div>

                        <Separator />

                        <div>
                            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Interment</p>
                            <p className="mt-1 text-sm font-medium">{formatDate(funeralCase.interment_date)}</p>
                            <p className="text-xs text-muted-foreground">
                                {formatTime(funeralCase.interment_time)} · {funeralCase.interment_place || "—"}
                            </p>
                        </div>

                        {pkgDetail && (
                            <>
                                <Separator />
                                <div>
                                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Balance</p>
                                    <p className={cn(
                                        "mt-1 text-lg font-semibold tabular-nums",
                                        isFullyPaid
                                            ? "text-emerald-600 dark:text-emerald-500"
                                            : "text-amber-600 dark:text-amber-500"
                                    )}>
                                        {formatCurrency(pkgDetail.remaining_balance ?? 0)}
                                    </p>
                                    <p className="text-xs text-muted-foreground">of {formatCurrency(pkgDetail.total_amount)}</p>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Casket out of stock warning */}
                    {casketOutOfStock && (
                        <div
                            role="alert"
                            className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-5 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
                        >
                            <div className="flex items-start gap-2.5">
                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <span>
                                    Cannot approve this case: the casket linked
                                    to this case <strong>{casket?.type}</strong>
                                    is out of stock.{" "}
                                    {isAdmin && canApprove
                                        ? "Update the casket or add stock before approving."
                                        : "Add casket stock before approving."}
                                </span>
                            </div>
                            {isAdmin && canApprove && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setUpdateCasketOpen(true)}
                                    className="w-full gap-1.5 border-amber-300 bg-amber-100/70 text-amber-900 hover:bg-amber-100 hover:text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950/70"
                                >
                                    <Box className="h-3.5 w-3.5" />
                                    Update Casket
                                </Button>
                            )}
                        </div>
                    )}

                    {/* Actions */}
                    <div className="space-y-2 rounded-lg border bg-card p-5">
                        {isAdmin && canApprove && !casketOutOfStock && (
                            <Button
                                onClick={() => setApproveOpen(true)}
                                className="w-full gap-1.5 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                            >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approve Case
                            </Button>
                        )}
                        {isAdmin && canApprove && casketOutOfStock && (
                            <Button
                                disabled
                                className="w-full gap-1.5 bg-muted text-muted-foreground cursor-not-allowed opacity-60"
                            >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approve Case — Casket Out of Stock
                            </Button>
                        )}

                        <Button
                            variant="outline"
                            onClick={() => setEditOpen(true)}
                            className="w-full gap-1.5"
                        >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit Deceased Details
                        </Button>
                    </div>
                </aside>
            </div>

            {/* Dialogs */}
            <ApproveCaseDialog
                open={approveOpen}
                onOpenChange={setApproveOpen}
                caseNumber={funeralCase.case_number}
                loading={approving}
                isFullyPaid={isFullyPaid}
                requiresCremationExpense={
                    funeralCase.interment_type === "cremation" &&
                    !funeralCase.client_package?.service_package
                        ?.includes_cremation &&
                    expenses !== null &&
                    !expenses.some((e) => e.type === "cremation")
                }
                requiresCasketStock={casketOutOfStock}
                onConfirm={handleApprove}
            />

            <EditDeceasedProfileDialog
                open={editOpen}
                onOpenChange={setEditOpen}
                funeralCase={funeralCase}
                profile={profile}
                onSaved={handleSaved}
            />

            <UpdateCaseCasketDialog
                open={updateCasketOpen}
                onOpenChange={setUpdateCasketOpen}
                funeralCase={funeralCase}
                onSaved={handleSaved}
            />
        </div>
    )
}

export default FuneralCaseDetails