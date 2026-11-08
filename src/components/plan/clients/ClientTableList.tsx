import { useState, useCallback, useEffect, useRef } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Users,
  Inbox,
  Phone,
  MapPin,
  Archive,
  Loader2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from "lucide-react"
import type { Client, ClientPagination } from "@/types/plan.type"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { useAuth } from "@/contexts/AuthContext"
import EmptyState from "@/components/EmptyState"
import { fetchClients } from "@/services/plan.service"
import { AxiosError } from "axios"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { formatPersonNameWithInitial } from "@/lib/name_formatter"

interface Props {
  clients: ClientPagination
  setClients: React.Dispatch<React.SetStateAction<ClientPagination>>
  searchTerm?: string
  statusFilter?: string
  onClearFilters?: () => void
  onCreate?: () => void
}

/* ---------- Helpers ---------- */

const getInitials = (f_name?: string, l_name?: string) => {
  if (!f_name || !l_name) return "CL"
  return `${f_name.charAt(0)}${l_name.charAt(0)}`.toUpperCase()
}

const calculateAge = (dob?: string | null): number | null => {
  if (!dob) return null
  const birthDate = new Date(dob)
  if (isNaN(birthDate.getTime())) return null
  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age--
  return age
}

const statusVariant = (status?: string): "default" | "secondary" | "destructive" | "outline" => {
  switch ((status || "").toLowerCase()) {
    case "active": return "default"
    case "inactive": return "secondary"
    case "deceased": return "destructive"
    default: return "outline"
  }
}

const capitalize = (s?: string) =>
  s ? s.charAt(0).toUpperCase() + s.slice(1) : "N/A"

const getClientRowData = (client: Client) => {
  const age = calculateAge(client.dob)
  const totalPackages = client.packages?.length ?? 0
  const activePackages =
    client.packages?.filter(
      (p) => p.status === "active" || p.status === "ready_for_use"
    ).length ?? 0
  const overduePackages = countOverduePackages(client)
  const fullName =
    formatPersonNameWithInitial(client) || "Unnamed Client"
  return { age, totalPackages, activePackages, overduePackages, fullName }
}

/** Count packages that have at least one unpaid invoice past its due date. */
const countOverduePackages = (client: Client): number => {
  if (!client.packages) return 0
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return client.packages.filter((pkg) => {
    const detail = pkg.details?.[0]
    if (!detail?.payment_invoices) return false
    return detail.payment_invoices.some((inv) => {
      if (inv.status === 'paid' || inv.status === 'cancelled') return false
      if (!inv.due_date) return false
      const due = new Date(inv.due_date)
      due.setHours(0, 0, 0, 0)
      return due < today
    })
  }).length
}

/* ---------- Main component ---------- */

const ClientTableList = ({
  clients,
  setClients,
  searchTerm = "",
  statusFilter = "all",
  onClearFilters,
  onCreate,
}: Props) => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const prefix = user!.active_role === "admin" ? "/admin" : "/frontdesk"

  const { data } = clients

  const [page, setPage] = useState<number>(
    Number(searchParams.get("page") || 1)
  )

  const isFiltered = Boolean(searchTerm) || statusFilter !== "all"

  const openClient = useCallback(
    (client: Client) => {
      navigate(`${prefix}/clients/${client.id}`)
    },
    [navigate, prefix]
  )

  const goToCreateCase = useCallback(
    (client: Client) => {
      navigate(`${prefix}/cases/new?client=${client.id}`, {
        state: { client },
      })
    },
    [navigate, prefix]
  )

  const buildQueryString = (pageNum: number): string => {
    const params = new URLSearchParams()
    if (pageNum > 1) params.set("page", String(pageNum))

    const searchVal = searchParams.get("search")
    if (searchVal) params.set("search", searchVal)

    const statusVal = searchParams.get("status")
    if (statusVal && statusVal !== "all") params.set("status", statusVal)

    const q = params.toString()
    return q ? `?${q}` : ""
  }

  const reqIdRef = useRef(0)
  const [isFetching, setIsFetching] = useState(false)

  async function fetchClientsWithFilters(pageNum: number) {
    const myId = ++reqIdRef.current
    setIsFetching(true)
    try {
      const queryString = buildQueryString(pageNum)
      const response = await fetchClients(queryString)
      if (myId !== reqIdRef.current) return
      setClients(response)
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response && axiosError.response.status >= 400) {
        // @ts-expect-error axios error shape
        toast.error(axiosError.response?.data?.message)
      }
    } finally {
      if (myId === reqIdRef.current) setIsFetching(false)
    }
  }

  async function handlePageChange(url: string | null) {
    if (!url) return
    const urlObject = new URL(url)
    const newPage = Number(urlObject.searchParams.get("page") || 1)

    const queryString = buildQueryString(newPage)
    const newPath = urlObject.pathname + queryString
    window.history.replaceState(null, "", newPath)

    setPage(newPage)
    await fetchClientsWithFilters(newPage)
  }

  useEffect(() => {
    const newPage = Number(searchParams.get("page") || 1)
    setPage(newPage)
    fetchClientsWithFilters(newPage)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  // ---- Empty states ----
  if (!data || data.length === 0) {
    if (isFiltered) {
      return (
        <EmptyState
          icon={Inbox}
          title="No Results Found"
          description="No clients match your search criteria. Try adjusting your filters."
          action={
            onClearFilters ? (
              <Button variant="outline" onClick={onClearFilters}>
                Clear Filters
              </Button>
            ) : undefined
          }
        />
      )
    }
    return (
      <EmptyState
        icon={Users}
        title="No Clients Enrolled"
        description="Get started by enrolling your first client."
        action={
          onCreate ? (
            <Button onClick={onCreate}>Create First Client</Button>
          ) : undefined
        }
      />
    )
  }

  const isFilteredActive = isFiltered
  const currentPage = clients.current_page ?? 1
  const lastPage = clients.last_page ?? 1

  return (
    <Card className="overflow-hidden border bg-card text-card-foreground shadow-sm gap-0 py-0">
      {/* ---------- Header ---------- */}
      <CardHeader className="flex flex-col gap-2 border-b bg-muted/20 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <CardTitle className="text-base font-semibold">
            Client List
          </CardTitle>
          <Badge variant="secondary" className="rounded-full font-normal">
            {clients.total} {clients.total === 1 ? "client" : "clients"}
          </Badge>
        </div>

        {isFilteredActive && onClearFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-7 self-start text-xs text-muted-foreground hover:text-foreground sm:self-auto"
          >
            Clear filters
          </Button>
        )}
      </CardHeader>

      {/* ---------- Table ---------- */}
      <CardContent className="relative p-0">
        <div className="relative overflow-hidden">
          {/* Loading overlay */}
          <div
            role="status"
            aria-live="polite"
            aria-hidden={!isFetching}
            className={cn(
              "pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-background/60 backdrop-blur-[1px] transition-opacity duration-200",
              isFetching ? "opacity-100" : "opacity-0"
            )}
          >
            <div className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 shadow-sm">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">
                Loading…
              </span>
            </div>
          </div>

          <div
            className="overflow-x-auto"
            aria-busy={isFetching}
          >
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
                <TableRow className="border-b bg-muted/40 hover:bg-muted/40">
                  <TableHead className="pl-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Client
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Contact
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Address
                  </TableHead>
                  <TableHead className="w-[80px] text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Age
                  </TableHead>
                  <TableHead className="w-[140px] text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Packages
                  </TableHead>
                  <TableHead className="w-[110px] text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Status
                  </TableHead>
                  <TableHead className="w-[240px] pr-6 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {data.map((client) => {
                  const { age, totalPackages, activePackages, overduePackages, fullName } =
                    getClientRowData(client)
                  const status = client.status || "inactive"
                  const hasActivePackage = activePackages > 0

                  return (
                    <TableRow
                      key={client.id}
                      className={cn(
                        "group cursor-pointer border-b transition-colors",
                        "hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none",
                        "border-l-2 border-l-transparent hover:border-l-primary/60"
                      )}
                      tabIndex={0}
                      role="button"
                      aria-label={`View ${fullName}`}
                      aria-disabled={isFetching}
                      onClick={() => !isFetching && openClient(client)}
                      onKeyDown={(e) => {
                        if (isFetching) return
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault()
                          openClient(client)
                        }
                      }}
                    >
                      {/* Client */}
                      <TableCell className="pl-5">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9 shrink-0">
                            <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                              {getInitials(client.l_name, client.f_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {fullName}
                              {overduePackages > 0 && (
                                <Badge
                                  variant="destructive"
                                  className="ml-1 text-[10px] px-1.5 py-0"
                                >
                                  <AlertTriangle className="h-3 w-3 shrink-0 mr-0.5" />
                                  OVERDUE
                                  {overduePackages > 1 && ` ×${overduePackages}`}
                                </Badge>
                              )}
                            </p>
                            <p className="truncate text-xs capitalize text-muted-foreground">
                              {capitalize(client.civil_status)} ·{" "}
                              {capitalize(client.sex)}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      {/* Contact */}
                      <TableCell>
                        <div className="space-y-0.5">
                          {client.contact_number && (
                            <div className="flex items-center gap-1.5 text-sm">
                              <Phone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                              <span>{client.contact_number}</span>
                            </div>
                          )}
                          {client.email && (
                            <div className="max-w-[180px] truncate text-xs text-muted-foreground">
                              {client.email}
                            </div>
                          )}
                        </div>
                      </TableCell>

                      {/* Address */}
                      <TableCell>
                        <div className="flex max-w-[240px] items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate text-sm text-muted-foreground">
                            {client.address || "—"}
                          </span>
                        </div>
                      </TableCell>

                      {/* Age */}
                      <TableCell className="text-center">
                        <span className="text-sm font-medium tabular-nums">
                          {age !== null ? age : "—"}
                        </span>
                      </TableCell>

                      {/* Packages */}
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <Badge
                            variant="secondary"
                            className="text-xs font-normal tabular-nums"
                          >
                            {totalPackages}
                          </Badge>
                          {activePackages > 0 && (
                            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-500">
                              {activePackages} active
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Status */}
                      <TableCell className="text-center">
                        <Badge
                          variant={statusVariant(status)}
                          className="text-xs capitalize"
                        >
                          {status}
                        </Badge>
                      </TableCell>

                      {/* Actions */}
                      <TableCell
                        className="pr-6 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Tooltip>
                          <TooltipTrigger>
                            <span>
                              <Button
                                size="sm"
                                disabled={!hasActivePackage || isFetching}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  goToCreateCase(client)
                                }}
                                className="h-8 gap-1.5 text-xs"
                              >
                                <Archive className="h-3.5 w-3.5" />
                                Create Case
                              </Button>
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>
                            {hasActivePackage
                              ? "File a funeral case for this client"
                              : "Client has no active package. Add a package first."}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>

      {/* ---------- Pagination footer ---------- */}
      <div className="flex flex-col gap-3 border-t bg-muted/20 px-6 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-muted-foreground">
          Showing{" "}
          <span className="font-medium text-foreground tabular-nums">
            {clients.from ?? 0}–{clients.to ?? 0}
          </span>{" "}
          of{" "}
          <span className="font-medium text-foreground tabular-nums">
            {clients.total}
          </span>
        </span>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1"
            disabled={!clients.prev_page_url || isFetching}
            onClick={() => handlePageChange(clients.prev_page_url)}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </Button>

          <span className="rounded-md border px-3 py-1 text-xs font-medium tabular-nums text-muted-foreground">
            Page {currentPage} of {lastPage}
          </span>

          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1"
            disabled={!clients.next_page_url || isFetching}
            onClick={() => handlePageChange(clients.next_page_url)}
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  )
}

export default ClientTableList