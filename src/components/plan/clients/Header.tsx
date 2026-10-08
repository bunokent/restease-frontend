import {
    Search,
    RefreshCw,
    Plus,
    X,
    Users,
    UserCheck,
    UserX,
    Skull,
    UserRound,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button, buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"

export interface ClientStats {
    total: number
    active: number
    inactive: number
    deceased: number
}

interface Props {
    searchTerm: string
    onSearchChange: (value: string) => void
    onSearchSubmit: () => void
    onSearchClear: () => void
    statusFilter: string
    onStatusFilterChange: (value: string) => void
    onRefresh: () => void
    isLoading?: boolean
    stats?: ClientStats
}

const Header = ({
    searchTerm,
    onSearchChange,
    onSearchSubmit,
    onSearchClear,
    statusFilter,
    onStatusFilterChange,
    onRefresh,
    isLoading,
    stats,
}: Props) => {
    const total = stats?.total ?? 0
    const active = stats?.active ?? 0
    const inactive = stats?.inactive ?? 0
    const deceased = stats?.deceased ?? 0

    // Clients that need attention = anything not active
    const attention = inactive + deceased
    const hasWarnings = attention > 0

    return (
        <div className="relative mb-4 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
            {/* Decorative glow */}
            <div
                aria-hidden
                className={cn(
                    "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
                    hasWarnings ? "bg-destructive" : "bg-primary"
                )}
            />

            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                {/* ---------- Title block ---------- */}
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge
                            variant="outline"
                            className="gap-1.5 rounded-full text-xs font-medium"
                        >
                            <span
                                className={cn(
                                    "h-1.5 w-1.5 rounded-full",
                                    hasWarnings ? "bg-destructive" : "bg-primary"
                                )}
                            />
                            Clients
                        </Badge>
                        {hasWarnings && (
                            <Badge
                                variant="destructive"
                                className="gap-1.5 rounded-full text-xs font-medium"
                            >
                                <UserX className="h-3 w-3" />
                                {attention} need attention
                            </Badge>
                        )}
                    </div>

                    <div>
                        <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                            Manage Records
                        </p>
                        <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                            <Users className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                            Clients
                        </h1>
                    </div>

                    <p className="max-w-xl text-sm text-muted-foreground">
                        Browse, search, and manage the client catalog. Track
                        status, packages, and contacts across all records.
                    </p>
                </div>

                {/* ---------- Actions ---------- */}
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
                    <form
                        className="flex items-center gap-2"
                        onSubmit={(e) => {
                            e.preventDefault()
                            onSearchSubmit()
                        }}
                    >
                        <div className="relative">
                            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search name, phone, email…"
                                value={searchTerm}
                                onChange={(e) =>
                                    onSearchChange(e.target.value)
                                }
                                className="pl-8 pr-8 sm:w-[220px]"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={onSearchClear}
                                    aria-label="Clear search"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition hover:text-foreground"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>

                        <Button type="submit" variant="outline" size="sm">
                            Search
                        </Button>
                    </form>

                    <Select
                        value={statusFilter}
                        onValueChange={(value) =>
                            onStatusFilterChange(value ?? "all")
                        }
                    >
                        <SelectTrigger className="sm:w-[140px]">
                            <SelectValue
                                placeholder="Status"
                                className="capitalize"
                            />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="deceased">Deceased</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                    </Select>

                    <Button
                        variant="outline"
                        size="icon"
                        onClick={onRefresh}
                        disabled={isLoading}
                        aria-label="Refresh"
                    >
                        <RefreshCw
                            className={cn(
                                "h-4 w-4",
                                isLoading && "animate-spin"
                            )}
                        />
                    </Button>

                    <Link
                        to="/admin/clients/create"
                        className={cn(buttonVariants({ size: "lg" }), "shadow-sm")}
                    >
                        <Plus className="mr-1 h-4 w-4" />
                        New Client
                    </Link>
                </div>
            </div>

            {/* ---------- Stat strip ---------- */}
            {stats && (
                <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
                    <Stat
                        label="Total Clients"
                        value={String(total)}
                        icon={UserRound}
                        valueClassName="text-foreground"
                        onClick={() => onStatusFilterChange("all")}
                        active={statusFilter === "all"}
                    />
                    <Stat
                        label="Active"
                        value={String(active)}
                        icon={UserCheck}
                        valueClassName="text-green-600 dark:text-green-500"
                        dot="bg-green-500"
                        onClick={() => onStatusFilterChange("active")}
                        active={statusFilter === "active"}
                    />
                    <Stat
                        label="Inactive"
                        value={String(inactive)}
                        icon={UserX}
                        valueClassName="text-orange-600 dark:text-orange-500"
                        dot="bg-orange-500"
                        onClick={() => onStatusFilterChange("inactive")}
                        active={statusFilter === "inactive"}
                    />
                    <Stat
                        label="Deceased"
                        value={String(deceased)}
                        icon={Skull}
                        valueClassName="text-red-600 dark:text-red-500"
                        dot="bg-red-500"
                        onClick={() => onStatusFilterChange("deceased")}
                        active={statusFilter === "deceased"}
                    />
                </div>
            )}

            {/* ---------- Footnote ---------- */}
            {stats && (
                <p className="relative mt-3 text-[11px] text-muted-foreground">
                    Breakdown reflects all {total} clients in the catalog.
                </p>
            )}
        </div>
    )
}

/* ---------- Stat tile ---------- */

function Stat({
    label,
    value,
    icon: Icon,
    valueClassName,
    dot,
    onClick,
    active,
}: {
    label: string
    value: string
    icon: React.ComponentType<{ className?: string }>
    valueClassName?: string
    dot?: string
    onClick?: () => void
    active?: boolean
}) {
    const interactive = Boolean(onClick)

    const content = (
        <div
            className={cn(
                "bg-background p-4 transition-colors",
                interactive &&
                    "cursor-pointer hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none",
                active && "bg-muted/40"
            )}
        >
            <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                <Icon className="h-3 w-3" />
                {label}
            </div>
            <div className="flex items-baseline gap-2">
                {dot && (
                    <span
                        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dot)}
                        aria-hidden
                    />
                )}
                <p
                    className={cn(
                        "truncate font-mono text-lg font-semibold tabular-nums",
                        valueClassName
                    )}
                >
                    {value}
                </p>
            </div>
        </div>
    )

    if (!interactive) return content

    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className="text-left"
        >
            {content}
        </button>
    )
}

export default Header