import {
    Ban,
    CheckCircle2,
    ClipboardList,
    Clock3,
    RefreshCw,
    Search,
    ShoppingCart,
    X,
    XCircle,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import type { ApplicantType, PreRegistrationCounts } from "@/types/pre-registration.type"
import { QUEUE_COPY } from "./queueCopy"

interface Props {
    applicantType: ApplicantType
    counts: PreRegistrationCounts | null
    status: string
    onStatusChange: (value: string) => void
    searchTerm: string
    onSearchChange: (value: string) => void
    isLoading: boolean
    onRefresh: () => void
}

export default function ReviewHeader({
    applicantType,
    counts,
    status,
    onStatusChange,
    searchTerm,
    onSearchChange,
    isLoading,
    onRefresh,
}: Props) {
    const copy = QUEUE_COPY[applicantType]
    const QueueIcon = applicantType === "client" ? ShoppingCart : ClipboardList
    const total =
        (counts?.pending ?? 0) +
        (counts?.approved ?? 0) +
        (counts?.rejected ?? 0) +
        (counts?.cancelled ?? 0)

    return (
        <div className="relative mb-4 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
            <div
                aria-hidden
                className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
            />

            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-3">
                    <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                        {copy.eyebrow}
                    </p>
                    <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                        <QueueIcon className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                        {copy.title}
                    </h1>
                    <p className="max-w-xl text-sm text-muted-foreground">
                        {copy.description}
                    </p>
                </div>

                <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
                    <form
                        className="flex items-center gap-2"
                        onSubmit={(event) => event.preventDefault()}
                    >
                        <div className="relative">
                            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                aria-label={copy.searchLabel}
                                placeholder={copy.searchPlaceholder}
                                value={searchTerm}
                                onChange={(event) => onSearchChange(event.target.value)}
                                className="pl-8 pr-8 sm:w-[230px]"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    aria-label="Clear search"
                                    onClick={() => onSearchChange("")}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition hover:text-foreground"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>
                    </form>

                    <Select
                        value={status}
                        onValueChange={(value) => onStatusChange(value ?? "pending")}
                    >
                        <SelectTrigger className="sm:w-[150px]" aria-label="Filter by status">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="approved">Approved</SelectItem>
                            <SelectItem value="rejected">Rejected</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                            <SelectItem value="all">All statuses</SelectItem>
                        </SelectContent>
                    </Select>

                    <Button
                        variant="outline"
                        size="icon"
                        onClick={onRefresh}
                        disabled={isLoading}
                        aria-label={copy.refreshLabel}
                    >
                        <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
                    </Button>
                </div>
            </div>

            {counts && (
                <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3 lg:grid-cols-5">
                    <Stat label="Total" value={total} icon={ClipboardList} />
                    <Stat
                        label="Pending"
                        value={counts.pending}
                        icon={Clock3}
                        valueClassName="text-amber-600 dark:text-amber-400"
                        dot="bg-amber-500"
                    />
                    <Stat
                        label="Approved"
                        value={counts.approved}
                        icon={CheckCircle2}
                        valueClassName="text-emerald-600 dark:text-emerald-500"
                        dot="bg-emerald-500"
                    />
                    <Stat
                        label="Rejected"
                        value={counts.rejected}
                        icon={XCircle}
                        valueClassName="text-red-600 dark:text-red-500"
                        dot="bg-red-500"
                    />
                    <Stat
                        label="Cancelled"
                        value={counts.cancelled}
                        icon={Ban}
                        valueClassName="text-zinc-600 dark:text-zinc-300"
                        dot="bg-zinc-500"
                    />
                </div>
            )}
        </div>
    )
}

function Stat({
    label,
    value,
    icon: Icon,
    valueClassName,
    dot,
}: {
    label: string
    value: number
    icon: LucideIcon
    valueClassName?: string
    dot?: string
}) {
    return (
        <div className="bg-background p-4">
            <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                <Icon className="h-3 w-3" />
                {label}
            </div>
            <div className="flex items-baseline gap-2">
                {dot && <span className={cn("h-1.5 w-1.5 rounded-full", dot)} aria-hidden />}
                <p
                    className={cn(
                        "font-mono text-lg font-semibold tabular-nums",
                        valueClassName
                    )}
                >
                    {value}
                </p>
            </div>
        </div>
    )
}
