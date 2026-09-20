import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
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
} from "lucide-react"
import type { FuneralCase } from "@/types/case.type"
import type { Casket } from "@/types/plan.type"

/* ============================================================
 * PROPS
 * ============================================================ */

interface Props {
    open: boolean
    funeralCase: FuneralCase | null
    onClose: () => void
    onEdit?: () => void
}

/* ============================================================
 * HELPERS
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
        year: "numeric",
        month: "long",
        day: "numeric",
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
        style: "currency",
        currency: "PHP",
        minimumFractionDigits: 2,
    }).format(n)
}

const statusVariant = (
    status?: string,
): "default" | "secondary" | "destructive" | "outline" => {
    switch ((status || "").toLowerCase()) {
        case "completed":
        case "active":
        case "fully_paid":
            return "default"
        case "ongoing":
        case "partial":
        case "in_progress":
            return "secondary"
        case "pending":
            return "outline"
        case "overdue":
        case "declined":
        case "cancelled":
            return "destructive"
        default:
            return "outline"
    }
}

const statusDot = (status?: string) => {
    switch ((status || "").toLowerCase()) {
        case "completed":
            return "bg-emerald-500"
        case "ongoing":
            return "bg-blue-500"
        case "pending":
            return "bg-amber-500"
        case "declined":
        case "cancelled":
            return "bg-red-500"
        default:
            return "bg-muted-foreground"
    }
}

/* ============================================================
 * SUBCOMPONENTS
 * ============================================================ */

const SectionHeader = ({
    icon: Icon,
    title,
    right,
}: {
    icon: React.ElementType
    title: string
    right?: React.ReactNode
}) => (
    <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                <Icon className="h-3.5 w-3.5 text-primary" />
            </div>
            <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
        </div>
        {right}
    </div>
)

const Field = ({
    label,
    value,
    icon: Icon,
}: {
    label: string
    value?: string | number | null
    icon?: React.ElementType
}) => (
    <div className="flex flex-col gap-0.5">
        <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {Icon && <Icon className="h-3 w-3" />}
            {label}
        </span>
        <span className="text-sm text-foreground">{value || "—"}</span>
    </div>
)

const StatCard = ({
    label,
    value,
    valueClassName,
    hint,
}: {
    label: string
    value: React.ReactNode
    valueClassName?: string
    hint?: string
}) => (
    <div className="rounded-lg border bg-card p-3">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {label}
        </p>
        <p
            className={`mt-1 text-base font-semibold tabular-nums ${
                valueClassName ?? ""
            }`}
        >
            {value}
        </p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
)

const InfoRow = ({
    label,
    value,
}: {
    label: string
    value: React.ReactNode
}) => (
    <div className="flex items-center justify-between gap-3 py-2">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-right text-sm font-medium">{value}</span>
    </div>
)

const CasketCard = ({ casket }: { casket: Casket }) => (
    <div className="rounded-lg border bg-muted/30 p-4">
        <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <Box className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <p className="truncate text-sm font-semibold" title={casket.type}>
                        {casket.type}
                    </p>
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
                <p className="text-base font-semibold tabular-nums">
                    {formatCurrency(casket.price)}
                </p>
            </div>
        </div>
    </div>
)

/* ============================================================
 * MAIN
 * ============================================================ */

const ViewFuneralCaseModal = ({
    open,
    funeralCase,
    onClose,
    onEdit,
}: Props) => {
    if (!funeralCase) return null

    const profile = funeralCase.deceased_profile
    const fullName =
        `${profile?.f_name || ""} ${profile?.l_name || ""}`.trim() || "Unnamed"
    const status = funeralCase.status || "pending"

    /* ---------- Package data ---------- */
    const clientPackage = funeralCase.client_package
    const servicePackage = clientPackage?.service_package
    const pkgDetail = clientPackage?.details?.[0]
    const casket = servicePackage?.casket
    const inclusions = servicePackage?.inclusions ?? []
    const beneficiaries = pkgDetail?.beneficiaries ?? []

    const paymentProgress = Math.min(
        Math.max(pkgDetail?.payment_progress ?? 0, 0),
        100,
    )
    const isFullyPaid = pkgDetail?.payment_status === "fully_paid"

    const IntermentIcon =
        funeralCase.interment_type === "cremation" ? Flame : Archive

    console.log(funeralCase)

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-w-4xl! max-h-[92vh] overflow-y-auto p-0">
                {/* ============================================================
                 * HERO HEADER
                 * ============================================================ */}
                <DialogHeader className="border-b bg-muted/30 px-6 pb-5 pt-6">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <User className="h-6 w-6" />
                            </div>
                            <div className="min-w-0">
                                <DialogTitle className="text-lg font-semibold leading-tight">
                                    {fullName}
                                </DialogTitle>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    {capitalize(profile?.sex)}
                                    {profile?.dob &&
                                        ` · Born ${formatDate(profile.dob)}`}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col items-end gap-2">
                            <Badge
                                variant="outline"
                                className="font-mono text-xs font-normal"
                            >
                                {funeralCase.case_number}
                            </Badge>
                            <Badge
                                variant={statusVariant(status)}
                                className="gap-1.5 text-xs capitalize"
                            >
                                <span
                                    className={`h-1.5 w-1.5 rounded-full ${statusDot(
                                        status,
                                    )}`}
                                />
                                {status}
                            </Badge>
                        </div>
                    </div>
                </DialogHeader>

                <div className="space-y-6 px-6 py-6">
                    {/* ============================================================
                     * INTERMENT DETAILS
                     * ============================================================ */}
                    <section>
                        <SectionHeader
                            icon={IntermentIcon}
                            title="Interment Details"
                        />
                        <div className="grid grid-cols-2 gap-4 rounded-lg border bg-card p-4 sm:grid-cols-4">
                            <Field
                                label="Date"
                                value={formatDate(funeralCase.interment_date)}
                                icon={CalendarDays}
                            />
                            <Field
                                label="Time"
                                value={formatTime(funeralCase.interment_time)}
                                icon={Clock}
                            />
                            <Field
                                label="Place"
                                value={funeralCase.interment_place}
                                icon={MapPin}
                            />
                            <Field
                                label="Type"
                                value={capitalize(funeralCase.interment_type)}
                            />
                        </div>
                    </section>

                    {/* ============================================================
                     * DECEASED PROFILE
                     * ============================================================ */}
                    <section>
                        <SectionHeader icon={User} title="Deceased Profile" />
                        <div className="rounded-lg border bg-card p-4">
                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                                <Field label="First Name" value={profile?.f_name} />
                                <Field label="Last Name" value={profile?.l_name} />
                                <Field label="Middle Name" value={profile?.m_name} />
                                <Field label="Sex" value={capitalize(profile?.sex)} />
                                <Field
                                    label="Date of Birth"
                                    value={formatDate(profile?.dob)}
                                />
                                <Field
                                    label="Civil Status"
                                    value={capitalize(profile?.civil_status)}
                                />
                                <Field label="Nationality" value={profile?.nationality} />
                                <Field label="Religion" value={profile?.religion} />
                                <Field label="Occupation" value={profile?.occupation} />
                                <Field
                                    label="Place of Death"
                                    value={profile?.place_of_death}
                                />
                                <Field
                                    label="Father's Name"
                                    value={profile?.name_of_father}
                                />
                                <Field
                                    label="Mother's Maiden Name"
                                    value={profile?.mother_maid_name}
                                />
                            </div>
                        </div>
                    </section>

                    {/* ============================================================
                     * INFORMANT
                     * ============================================================ */}
                    <section>
                        <SectionHeader icon={Users} title="Informant" />
                        <div className="rounded-lg border bg-card p-4">
                            <div className="grid grid-cols-3 gap-4">
                                <Field
                                    label="Name"
                                    value={profile?.informant_name}
                                />
                                <Field
                                    label="Relationship"
                                    value={capitalize(profile?.relationship)}
                                />
                                <Field
                                    label="Phone"
                                    value={profile?.phone_number}
                                    icon={Phone}
                                />
                            </div>
                        </div>
                    </section>

                    {/* ============================================================
                     * CLIENT PACKAGE
                     * ============================================================ */}
                    {clientPackage && (
                        <section>
                            <SectionHeader
                                icon={Box}
                                title="Client Package"
                                right={
                                    <div className="flex items-center gap-2">
                                        <Badge
                                            variant={statusVariant(
                                                clientPackage.status,
                                            )}
                                            className="capitalize"
                                        >
                                            {clientPackage.status}
                                        </Badge>
                                    </div>
                                }
                            />

                            <div className="space-y-3">
                                {/* Package summary */}
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <StatCard
                                        label="Package"
                                        value={servicePackage?.name ?? "—"}
                                    />
                                    <StatCard
                                        label="Quantity"
                                        value={clientPackage.quantity}
                                    />
                                    <StatCard
                                        label="Base Price"
                                        value={formatCurrency(
                                            servicePackage?.base_price,
                                        )}
                                    />
                                </div>

                                {/* Casket */}
                                {casket && <CasketCard casket={casket} />}
                            </div>
                        </section>
                    )}

                    {/* ============================================================
                     * PAYMENT
                     * ============================================================ */}
                    {pkgDetail && (
                        <section>
                            <SectionHeader
                                icon={Wallet}
                                title="Payment"
                                right={
                                    <Badge
                                        variant={statusVariant(
                                            pkgDetail.payment_status,
                                        )}
                                        className="capitalize"
                                    >
                                        {humanize(pkgDetail.payment_status)}
                                    </Badge>
                                }
                            />

                            <div className="space-y-3">
                                {/* Hero stats */}
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <StatCard
                                        label={
                                            isFullyPaid
                                                ? "Fully Paid"
                                                : "Remaining"
                                        }
                                        value={formatCurrency(
                                            pkgDetail.remaining_balance ?? 0,
                                        )}
                                        valueClassName={
                                            isFullyPaid
                                                ? "text-emerald-600 dark:text-emerald-500"
                                                : "text-amber-600 dark:text-amber-500"
                                        }
                                        hint={`Total: ${formatCurrency(
                                            pkgDetail.total_amount,
                                        )}`}
                                    />
                                    <StatCard
                                        label="Paid"
                                        value={formatCurrency(
                                            pkgDetail.total_paid ?? 0,
                                        )}
                                        valueClassName="text-emerald-600 dark:text-emerald-500"
                                    />
                                    <StatCard
                                        label="Per Installment"
                                        value={formatCurrency(
                                            pkgDetail.amount_per_installment ?? 0,
                                        )}
                                        hint={humanize(pkgDetail.mode_of_payment)}
                                    />
                                </div>

                                {/* Progress bar */}
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-muted-foreground">
                                            Progress
                                        </span>
                                        <span className="font-medium tabular-nums">
                                            {paymentProgress}%
                                        </span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                        <div
                                            className={
                                                "h-full transition-all " +
                                                (isFullyPaid
                                                    ? "bg-emerald-500"
                                                    : "bg-primary")
                                            }
                                            style={{
                                                width: `${paymentProgress}%`,
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* Meta */}
                                <div className="rounded-lg border bg-card px-4">
                                    <InfoRow
                                        label="Mode of Payment"
                                        value={humanize(pkgDetail.mode_of_payment)}
                                    />
                                    <Separator />
                                    <InfoRow
                                        label="Installment Term"
                                        value={
                                            pkgDetail.installment_term
                                                ? `${pkgDetail.installment_term} ${
                                                      pkgDetail.installment_term === 1
                                                          ? "Year"
                                                          : "Years"
                                                  }`
                                                : "—"
                                        }
                                    />
                                    <Separator />
                                    <InfoRow
                                        label="Service Status"
                                        value={
                                            <Badge
                                                variant={statusVariant(
                                                    pkgDetail.service_status,
                                                )}
                                                className="capitalize"
                                            >
                                                {humanize(
                                                    pkgDetail.service_status,
                                                )}
                                            </Badge>
                                        }
                                    />
                                </div>
                            </div>
                        </section>
                    )}

                    {/* ============================================================
                     * SCHEDULE
                     * ============================================================ */}
                    {pkgDetail && (
                        <section>
                            <SectionHeader icon={Calendar} title="Schedule" />
                            <div className="rounded-lg border bg-card px-4">
                                <InfoRow
                                    label="Payment Start"
                                    value={formatDate(pkgDetail.payment_start_date)}
                                />
                                <Separator />
                                <InfoRow
                                    label="Payment End"
                                    value={formatDate(pkgDetail.payment_end_date)}
                                />
                                <Separator />
                                <InfoRow
                                    label="Service Start"
                                    value={formatDate(pkgDetail.service_start_date)}
                                />
                                <Separator />
                                <InfoRow
                                    label="Service End"
                                    value={formatDate(pkgDetail.service_end_date)}
                                />
                            </div>
                        </section>
                    )}

                    {/* ============================================================
                     * INCLUSIONS
                     * ============================================================ */}
                    {inclusions.length > 0 && (
                        <section>
                            <SectionHeader
                                icon={CheckCircle2}
                                title={`Inclusions (${inclusions.length})`}
                            />
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {inclusions.map((inclusion) => (
                                    <div
                                        key={inclusion.id}
                                        className="rounded-lg border bg-card p-3"
                                    >
                                        <div className="flex items-start gap-2">
                                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-500" />
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium">
                                                    {inclusion.name}
                                                </p>
                                                {inclusion.description && (
                                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                                        {inclusion.description}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* ============================================================
                     * BENEFICIARIES
                     * ============================================================ */}
                    {beneficiaries.length > 0 && (
                        <section>
                            <SectionHeader
                                icon={Users}
                                title={`Beneficiaries (${beneficiaries.length})`}
                            />
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {beneficiaries.map((b) => (
                                    <div
                                        key={b.id}
                                        className="rounded-lg border bg-card p-3"
                                    >
                                        <p className="text-sm font-medium">
                                            {b.name}
                                        </p>
                                        <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                                            <p>
                                                <span className="text-muted-foreground/70">
                                                    Relationship:
                                                </span>{" "}
                                                <span className="text-foreground capitalize">
                                                    {b.beneficiary_relationship}
                                                </span>
                                            </p>
                                            <p>
                                                <span className="text-muted-foreground/70">
                                                    Birthdate:
                                                </span>{" "}
                                                <span className="text-foreground">
                                                    {formatDate(
                                                        b.beneficiary_birthdate,
                                                    )}
                                                </span>
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>

                {/* ============================================================
                 * FOOTER
                 * ============================================================ */}
                <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t bg-background/95 px-6 py-4 backdrop-blur supports-[backdrop-filter]:bg-background/80">
                    <Button variant="outline" onClick={onClose}>
                        Close
                    </Button>
                    {onEdit && (
                        <Button onClick={onEdit} className="gap-1.5">
                            <Pencil className="h-3.5 w-3.5" />
                            Edit Case
                        </Button>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default ViewFuneralCaseModal