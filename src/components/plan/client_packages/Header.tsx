import { Link } from "react-router-dom"
import {
  Package,
  Plus,
  ArrowLeft,
  Phone,
  Calendar,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  User,
  Heart,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { Client, ClientPackage } from "@/types/plan.type"
import { cn } from "@/lib/utils"
import { formatPersonName } from "@/lib/string_helpers"

interface Props {
  client: Client
  packages: ClientPackage[]
  prefix: string
  onAddPackage: () => void
  isRefreshing?: boolean
}

/* ---------- Client status badge ---------- */

const CLIENT_STATUS_TONES: Record<
  string,
  { label: string; dot: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  active: {
    label: "Active",
    dot: "bg-emerald-500",
    variant: "outline",
  },
  inactive: {
    label: "Inactive",
    dot: "bg-zinc-400",
    variant: "outline",
  },
  deceased: {
    label: "Deceased",
    dot: "bg-rose-500",
    variant: "destructive",
  },
}

const getClientStatusTone = (status?: string | null) => {
  const key = (status || "").toLowerCase()
  return CLIENT_STATUS_TONES[key] ?? CLIENT_STATUS_TONES.inactive
}

/* ---------- Date formatter ---------- */

const formatDate = (value?: string | null) => {
  if (!value) return "N/A"
  const d = new Date(value)
  if (isNaN(d.getTime())) return value
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

const capitalize = (s?: string | null) =>
  s ? s.charAt(0).toUpperCase() + s.slice(1) : "N/A"

/* ---------- Header ---------- */

const Header = ({
  client,
  packages,
  prefix,
  onAddPackage,
  isRefreshing = false,
}: Props) => {
  const clientName = formatPersonName(client) || "Client"

  // Correct buckets per the migration enum:
  // active, suspended, transferred, ready_for_use, subject_for_approval, used
  const total = packages.length
  const active = packages.filter((p) => p.status === "active").length
  const readyForUse = packages.filter(
    (p) => p.status === "ready_for_use"
  ).length
  const suspended = packages.filter((p) => p.status === "suspended").length

  const statusTone = getClientStatusTone(client.status)
  const isDeceased = (client.status || "").toLowerCase() === "deceased"

  return (
    <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
      {/* Decorative glow — rose when deceased, primary otherwise */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
          isDeceased ? "bg-rose-500" : "bg-primary"
        )}
      />

      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        {/* ---------- Title block ---------- */}
        <div className="space-y-3">
          <Link
            to={`${prefix}/clients`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Clients
          </Link>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Client Packages
              </p>
              <Badge
                variant={statusTone.variant}
                className="gap-1.5 rounded-full text-xs font-medium"
              >
                <span
                  className={cn("h-1.5 w-1.5 rounded-full", statusTone.dot)}
                />
                {statusTone.label}
              </Badge>
            </div>

            <h1 className="mt-2 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              <Package className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
              <span className="truncate">{clientName}</span>
            </h1>
          </div>

          <p className="max-w-xl text-sm text-muted-foreground">
            Manage subscriptions, process payments, and track package
            status for this client.
          </p>
        </div>

        {/* ---------- Actions ---------- */}
        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <Button onClick={onAddPackage} size="lg" className="shadow-sm">
            <Plus className="mr-1 h-4 w-4" />
            Add Package
          </Button>
        </div>
      </div>

      {/* ---------- Stat strip ---------- */}
      <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
        <Stat
          label="Total Packages"
          value={String(total)}
          icon={Package}
          valueClassName="text-foreground"
        />
        <Stat
          label="Active"
          value={String(active)}
          icon={CheckCircle2}
          valueClassName="text-green-600 dark:text-green-500"
          dot="bg-green-500"
        />
        <Stat
          label="Ready For Use"
          value={String(readyForUse)}
          icon={Loader2}
          valueClassName="text-blue-600 dark:text-blue-500"
          dot="bg-blue-500"
        />
        <Stat
          label="Suspended"
          value={String(suspended)}
          icon={AlertTriangle}
          valueClassName="text-amber-600 dark:text-amber-500"
          dot="bg-amber-500"
        />
      </div>

      {/* ---------- Client summary bar ---------- */}
      <div className="relative mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
        <SummaryItem
          icon={User}
          label="Sex"
          value={capitalize(client.sex)}
        />
        <SummaryItem
          icon={Calendar}
          label="Birthdate"
          value={formatDate(client.dob)}
        />
        <SummaryItem
          icon={Heart}
          label="Civil Status"
          value={capitalize(client.civil_status)}
        />
        <SummaryItem
          icon={Phone}
          label="Contact"
          value={client.contact_number || "N/A"}
        />
      </div>

      {isRefreshing && (
        <p className="relative mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" />
          Refreshing package data…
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
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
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
}

/* ---------- Summary item ---------- */

function SummaryItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="bg-background px-4 py-3">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p className="truncate text-sm font-medium">{value}</p>
    </div>
  )
}

export default Header