import * as React from "react"
import { Link, useNavigate } from "react-router-dom"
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
  Package,
  Archive,
} from "lucide-react"
import type { Client } from "@/types/plan.type"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAuth } from "@/contexts/AuthContext";
import EmptyState from "@/components/EmptyState"

interface Props {
  clients: Client[]
  setOpenView: React.Dispatch<React.SetStateAction<boolean>>
  setCurrentClient: React.Dispatch<React.SetStateAction<Client | null>>
  onRefresh?: () => void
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
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }
  return age
}

const statusVariant = (status?: string): "default" | "secondary" | "destructive" => {
  switch ((status || "").toLowerCase()) {
    case "active":
      return "default"
    case "inactive":
      return "secondary"
    default:
      return "destructive"
  }
}

const capitalize = (s?: string) =>
  s ? s.charAt(0).toUpperCase() + s.slice(1) : "N/A"

const getClientRowData = (client: Client) => {
  const age = calculateAge(client.dob)
  const totalPackages = client.packages?.length ?? 0
  const activePackages = client.packages?.filter((p) => p.status === "active").length ?? 0
  const fullName =
    `${client.f_name || ""} ${client.l_name || ""}`.trim() || "Unnamed Client"

  return { age, totalPackages, activePackages, fullName }
}

/* ---------- Main component ---------- */

const ClientTableList = ({
  clients,
  setOpenView,
  setCurrentClient,
  searchTerm = "",
  statusFilter = "all",
  onClearFilters,
  onCreate,
}: Props) => {
  const navigate = useNavigate()
  const isFiltered = Boolean(searchTerm) || statusFilter !== "all"
  const { user } = useAuth()
  const prefix = user!.active_role === "admin" ? "/admin" : "/frontdesk"

  const openClient = React.useCallback(
    (client: Client) => {
      setCurrentClient(client)
      setOpenView(true)
    },
    [setCurrentClient, setOpenView],
  )

  const goToCreateCase = React.useCallback(
    (clientId: number) => {
      navigate(`${prefix}/cases/new?client=${clientId}`)
    },
    [navigate],
  )

  // ---- Empty states ----
  if (!clients || clients.length === 0) {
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

  return (
    <Card className="border bg-card text-card-foreground">
      <CardHeader className="pb-3 px-6">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-lg font-semibold">
            Client List
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              ({clients.length} {clients.length === 1 ? "client" : "clients"})
            </span>
          </CardTitle>
          {isFiltered && onClearFilters && (
            <Button variant="ghost" size="sm" onClick={onClearFilters} className="text-xs">
              Clear filters
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead>Client</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Address</TableHead>
                <TableHead className="text-center w-[80px]">Age</TableHead>
                <TableHead className="text-center w-[140px]">Packages</TableHead>
                <TableHead className="text-center w-[110px]">Status</TableHead>
                <TableHead className="text-right w-[240px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client, index) => {
                const { age, totalPackages, activePackages, fullName } =
                  getClientRowData(client)
                const status = client.status || "inactive"
                const hasActivePackage = activePackages > 0

                return (
                  <TableRow
                    key={client.id}
                    className="cursor-pointer transition-colors hover:bg-muted/40 focus-visible:bg-muted/40"
                    tabIndex={0}
                    role="button"
                    aria-label={`View ${fullName}`}
                    onClick={() => openClient(client)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        openClient(client)
                      }
                    }}
                  >
                    {/* Client */}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                            {getInitials(client.f_name, client.l_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate max-w-[200px]">
                            {fullName}
                          </p>
                          <p className="text-xs text-muted-foreground capitalize">
                            {capitalize(client.civil_status)} · {capitalize(client.sex)}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    {/* Contact */}
                    <TableCell>
                      <div className="space-y-0.5">
                        {client.contact_number && (
                          <div className="flex items-center gap-1.5 text-sm">
                            <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <span>{client.contact_number}</span>
                          </div>
                        )}
                        {client.email && (
                          <div className="text-xs text-muted-foreground truncate max-w-[180px]">
                            {client.email}
                          </div>
                        )}
                      </div>
                    </TableCell>

                    {/* Address */}
                    <TableCell>
                      <div className="flex items-start gap-1.5 max-w-[240px]">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                        <span className="text-sm line-clamp-2 text-muted-foreground">
                          {client.address || "—"}
                        </span>
                      </div>
                    </TableCell>

                    {/* Age */}
                    <TableCell className="text-center">
                      <span className="text-sm font-medium">
                        {age !== null ? `${age}` : "—"}
                      </span>
                    </TableCell>

                    {/* Packages */}
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Badge variant="secondary" className="text-xs font-normal">
                          {totalPackages}
                        </Badge>
                        {activePackages > 0 && (
                          <span className="text-xs text-green-600 dark:text-green-500 font-medium">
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
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-2">
                        {/* Packages */}
                        <Link
                          to={`${prefix}/clients/${client.id}/packages`}
                          aria-label={`View packages for ${fullName}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-background px-3 text-xs font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          <Package className="h-3.5 w-3.5" />
                          Packages
                        </Link>

                        {/* Create Case — disabled when no active package */}
                        <Tooltip>
                          <TooltipTrigger
                              render={
                                  <Button
                                      size="sm"
                                      variant="default"
                                      disabled={!hasActivePackage}
                                      onClick={(e) => {
                                          e.stopPropagation()
                                          goToCreateCase(client.id)
                                      }}
                                      className="h-8 gap-1.5 text-xs"
                                  />
                              }
                          >
                              <Archive className="h-3.5 w-3.5" />
                              Create Case
                          </TooltipTrigger>
                          <TooltipContent>
                              {hasActivePackage
                                  ? "File a funeral case for this client"
                                  : "Client has no active package. Add a package first."}
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}

export default ClientTableList