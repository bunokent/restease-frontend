import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  CalendarClock,
  Church,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react"
import EmptyState from "@/components/EmptyState"
import ChapelFormDialog from "@/components/chapel/ChapelFormDialog"
import type { Chapel, ChapelStatus } from "@/types/chapel.type"
import { getChapels } from "@/services/chapel.service"
import { extractApiError } from "@/lib/apiError"
import { cn } from "@/lib/utils"
import { useNavigate } from "react-router-dom"

const STATUS_LABELS: Record<ChapelStatus, string> = {
  available: "Available",
  unavailable: "Unavailable",
  maintenance: "Maintenance",
}

const STATUS_STYLES: Record<ChapelStatus, string> = {
  available: "border-emerald-200 bg-emerald-50 text-emerald-700",
  unavailable: "border-red-200 bg-red-50 text-red-700",
  maintenance: "border-amber-200 bg-amber-50 text-amber-700",
}

const formatPrice = (value: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(value) || 0)

const ChapelIndex = () => {
  const navigate = useNavigate()
  const [chapels, setChapels] = React.useState<Chapel[]>([])
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<"all" | ChapelStatus>(
    "all"
  )

  const [showForm, setShowForm] = React.useState(false)
  const [editingChapel, setEditingChapel] = React.useState<Chapel | null>(null)

  const fetchChapels = React.useCallback(async (background = false) => {
    if (background) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }
    setError(null)

    try {
      const response = await getChapels()
      setChapels(response.data.chapels ?? [])
    } catch (err) {
      setError(extractApiError(err, "Failed to load chapels."))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  React.useEffect(() => {
    void fetchChapels()
  }, [fetchChapels])

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase()

    return chapels.filter((chapel) => {
      if (statusFilter !== "all" && chapel.status !== statusFilter) return false
      if (!term) return true

      return (
        chapel.name.toLowerCase().includes(term) ||
        chapel.code.toLowerCase().includes(term) ||
        chapel.address.toLowerCase().includes(term)
      )
    })
  }, [chapels, search, statusFilter])

  const counts = React.useMemo(
    () => ({
      total: chapels.length,
      available: chapels.filter((chapel) => chapel.status === "available")
        .length,
      blocked: chapels.filter((chapel) => chapel.status !== "available").length,
    }),
    [chapels]
  )

  const openCreate = () => {
    setEditingChapel(null)
    setShowForm(true)
  }

  const openEdit = (chapel: Chapel) => {
    setEditingChapel(chapel)
    setShowForm(true)
  }

  const viewSchedules = (chapel: Chapel) => {
    const basePath = window.location.pathname.startsWith("/frontdesk")
      ? "/frontdesk/chapels"
      : "/admin/chapels"
    navigate(`${basePath}/${chapel.id}/schedules`)
  }

  return (
    <div className="flex h-full flex-col gap-4 p-6">
      {/* ---------- Page header ---------- */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Operations
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <Church className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Chapels
              </h1>
            </div>
            <p className="max-w-xl text-sm text-muted-foreground">
              Manage the chapels available for wakes. Bookings are checked
              against the wake schedule, so only an available chapel with no
              overlapping reservation can be assigned to a case.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => void fetchChapels(true)}
              disabled={refreshing}
              aria-label="Refresh chapels"
            >
              <RefreshCw
                className={cn("h-4 w-4", refreshing && "animate-spin")}
              />
            </Button>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add Chapel
            </Button>
          </div>
        </div>
      </div>

      {/* ---------- Stats ---------- */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Total chapels", value: counts.total },
          { label: "Available", value: counts.available },
          { label: "Blocked", value: counts.blocked },
        ].map((stat) => (
          <Card key={stat.label} className="gap-1 py-4">
            <CardContent className="flex items-baseline justify-between px-5">
              <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {stat.label}
              </span>
              <span className="text-2xl font-semibold tabular-nums">
                {stat.value}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ---------- Filters ---------- */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, code, address…"
            className="pl-9"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "available", "unavailable", "maintenance"] as const).map(
            (value) => (
              <Button
                key={value}
                size="sm"
                variant={statusFilter === value ? "default" : "outline"}
                className="capitalize"
                onClick={() => setStatusFilter(value)}
              >
                {value}
              </Button>
            )
          )}
        </div>
      </div>

      {/* ---------- Content ---------- */}
      {error ? (
        <EmptyState
          icon={Church}
          title="Couldn't load chapels"
          description={error}
          action={
            <Button variant="outline" onClick={() => void fetchChapels()}>
              Try Again
            </Button>
          }
        />
      ) : loading ? (
        <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading chapels…
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Church}
          title={chapels.length === 0 ? "No Chapels Yet" : "No Chapels Match"}
          description={
            chapels.length === 0
              ? "Add the first chapel so it can be booked for a wake."
              : "Try a different search term or status filter."
          }
          action={
            chapels.length === 0 ? (
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Add Chapel
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("")
                  setStatusFilter("all")
                }}
              >
                Clear Filters
              </Button>
            )
          }
        />
      ) : (
        <Card className="gap-0 overflow-hidden border bg-card py-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/30 py-3">
            <CardTitle className="text-base font-semibold">
              Chapel Records
            </CardTitle>
            <Badge variant="secondary">
              {filtered.length} {filtered.length === 1 ? "chapel" : "chapels"}
            </Badge>
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow className="hover:bg-muted/40">
                    <TableHead className="min-w-[180px]">Chapel</TableHead>
                    <TableHead className="min-w-[220px]">Address</TableHead>
                    <TableHead className="w-[120px]">Price</TableHead>
                    <TableHead className="w-[130px]">Status</TableHead>
                    <TableHead className="w-[160px] text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filtered.map((chapel) => (
                    <TableRow key={chapel.id}>
                      <TableCell>
                        <p className="text-sm font-semibold">{chapel.name}</p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {chapel.code}
                        </p>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-start gap-1.5">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <span className="max-w-[320px] text-sm text-muted-foreground">
                            {chapel.address}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="text-sm font-medium tabular-nums">
                        {formatPrice(chapel.price)}
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "capitalize",
                            STATUS_STYLES[chapel.status]
                          )}
                        >
                          {STATUS_LABELS[chapel.status]}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8"
                            onClick={() => viewSchedules(chapel)}
                          >
                            <CalendarClock className="mr-1 h-3.5 w-3.5" />
                            View Schedules
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openEdit(chapel)}
                            aria-label={`Edit ${chapel.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      <ChapelFormDialog
        open={showForm}
        onOpenChange={setShowForm}
        chapel={editingChapel}
        onSaved={() => void fetchChapels(true)}
      />
    </div>
  )
}

export default ChapelIndex
