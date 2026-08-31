import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { 
  UserPlus, 
  Inbox,  
  Phone, 
  MapPin,  
  Users, 
  Eye,
  Mail,
  ChevronRight,
  MoreHorizontal
} from "lucide-react"
import * as React from "react"
import type { Client } from "@/types/plan.type"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface Props {
  clients: Client[]
  setOpenEnroll: React.Dispatch<React.SetStateAction<boolean>>
  setOpenView: React.Dispatch<React.SetStateAction<boolean>>
  setCurrentClient: React.Dispatch<React.SetStateAction<Client | null>>
  onRefresh: () => void
  searchTerm?: string
  statusFilter?: string
  onClearFilters?: () => void
}

const ClientTableList = ({
  clients,
  setOpenEnroll,
  setOpenView,
  setCurrentClient,
  searchTerm = "",
  statusFilter = "all",
  onClearFilters,
}: Props) => {
  const getInitials = (f_name: string, l_name: string) => {
    if (!f_name || !l_name) return "CL"
    return `${f_name.charAt(0)}${l_name.charAt(0)}`.toUpperCase()
  }

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "N/A"
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return dateString
      return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      })
    } catch {
      return dateString
    }
  }

  const calculateAge = (dob: string | null | undefined): number | null => {
    if (!dob) return null
    try {
      const birthDate = new Date(dob)
      if (isNaN(birthDate.getTime())) return null
      const today = new Date()
      let age = today.getFullYear() - birthDate.getFullYear()
      const monthDiff = today.getMonth() - birthDate.getMonth()
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--
      }
      return age
    } catch {
      return null
    }
  }

  const getTotalPackages = (client: Client): number => {
    return client.packages?.length || 0
  }

  const getActivePackages = (client: Client): number => {
    return client.packages?.filter(pkg => pkg.status === 'active').length || 0
  }

  const EmptyState = ({ 
    icon: Icon, 
    title, 
    description, 
    action 
  }: { 
    icon: React.ElementType, 
    title: string, 
    description: string, 
    action?: React.ReactNode 
  }) => (
    <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-4 py-12 sm:px-6 sm:py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
      <Icon
        className="mb-4 h-12 w-12 sm:h-16 sm:w-16 text-gray-400"
        strokeWidth={1.5}
      />
      <h3 className="mb-2 text-base sm:text-lg font-semibold text-gray-900 dark:text-white">
        {title}
      </h3>
      <p className="mb-6 max-w-md text-sm text-gray-500 dark:text-gray-400">
        {description}
      </p>
      {action}
    </div>
  )

  if (!clients || clients.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No Clients Enrolled"
        description="Get started by enrolling your first client."
        action={
          <Button
            onClick={() => setOpenEnroll(true)}
            className="cursor-pointer bg-blue-600 text-white hover:bg-blue-700 w-full sm:w-auto"
          >
            <UserPlus className="mr-2 h-4 w-4" />
            Enroll Your First Client
          </Button>
        }
      />
    )
  }

  if (clients.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title="No Results Found"
        description="No clients match your search criteria."
        action={
          (searchTerm || statusFilter !== "all") && onClearFilters ? (
            <Button
              variant="outline"
              onClick={onClearFilters}
              className="cursor-pointer w-full sm:w-auto"
            >
              Clear Filters
            </Button>
          ) : undefined
        }
      />
    )
  }

  return (
    <Card className="border bg-card text-card-foreground">
      <CardHeader className="pb-3 px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <CardTitle className="text-base sm:text-lg font-semibold">
            Client List
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              ({clients.length} clients)
            </span>
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="w-[40px] md:w-[50px]">#</TableHead>
                <TableHead>Client Name</TableHead>
                <TableHead className="hidden lg:table-cell">Contact</TableHead>
                <TableHead className="hidden xl:table-cell">Address</TableHead>
                <TableHead className="text-center">Age</TableHead>
                <TableHead className="text-center hidden sm:table-cell">Packages</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client, index) => {
                const fullName = `${client.f_name || ""} ${client.l_name || ""}`.trim() || "Unnamed Client"
                const status = client.status || "inactive"
                const statusLabel = status.charAt(0).toUpperCase() + status.slice(1)
                const isActive = status?.toLowerCase() === "active"
                const age = calculateAge(client.dob)
                const totalPackages = getTotalPackages(client)
                const activePackages = getActivePackages(client)
                
                return (
                  <TableRow 
                    key={client.id}
                    className="hover:bg-muted/30 transition-colors cursor-pointer group"
                    onClick={() => {
                      setOpenView(true)
                      setCurrentClient(client)
                    }}
                  >
                    <TableCell className="font-medium text-muted-foreground text-sm">
                      {index + 1}
                    </TableCell>
                    
                    <TableCell>
                      <div className="flex items-center gap-2 sm:gap-3">
                        <Avatar className="h-7 w-7 sm:h-8 sm:w-8">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            {getInitials(client.f_name || "", client.l_name || "")}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-xs sm:text-sm truncate max-w-[100px] sm:max-w-[150px]">
                            {fullName}
                          </p>
                          <p className="text-xs text-muted-foreground hidden sm:block">
                            {client.civil_status || "N/A"} • {client.sex || "N/A"}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    
                    <TableCell className="hidden lg:table-cell">
                      <div className="space-y-0.5">
                        {client.contact_number && (
                          <div className="flex items-center gap-1.5 text-sm">
                            <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <span className="text-xs sm:text-sm">{client.contact_number}</span>
                          </div>
                        )}
                        {client.email && (
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Mail className="h-3 w-3 shrink-0" />
                            <span className="truncate max-w-[120px]">{client.email}</span>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    
                    <TableCell className="hidden xl:table-cell">
                      <div className="flex items-start gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                        <span className="text-sm line-clamp-2 max-w-[150px]">
                          {client.address || "N/A"}
                        </span>
                      </div>
                    </TableCell>
                    
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center">
                        <span className="text-sm font-medium">
                          {age !== null ? `${age}y` : "N/A"}
                        </span>
                        {client.dob && (
                          <span className="text-xs text-muted-foreground hidden sm:inline">
                            {formatDate(client.dob)}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    
                    <TableCell className="text-center hidden sm:table-cell">
                      <div className="flex flex-col items-center">
                        <Badge variant="secondary" className="text-xs">
                          {totalPackages} total
                        </Badge>
                        {activePackages > 0 && (
                          <span className="text-xs text-muted-foreground mt-0.5">
                            {activePackages} active
                          </span>
                        )}
                      </div>
                    </TableCell>
                    
                    <TableCell className="text-center">
                      <Badge
                        variant={isActive ? "default" : "destructive"}
                        className="text-[10px] sm:text-xs px-1.5 sm:px-2.5"
                      >
                        {statusLabel}
                      </Badge>
                    </TableCell>
                    
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 sm:h-8 gap-1 text-xs hover:bg-primary/10 hover:text-primary hidden sm:flex"
                          onClick={(e) => {
                            e.stopPropagation()
                            setOpenView(true)
                            setCurrentClient(client)
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span className="hidden lg:inline">View</span>
                        </Button>
                        
                        {/* Mobile Actions Dropdown - FIXED: Without asChild */}
                        <div className="sm:hidden">
                          <DropdownMenu>
                            <DropdownMenuTrigger 
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setOpenView(true)
                                  setCurrentClient(client)
                                }}
                              >
                                <Eye className="mr-2 h-4 w-4" />
                                View Details
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        
                        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors hidden sm:block" />
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-border">
          {clients.map((client, index) => {
            const fullName = `${client.f_name || ""} ${client.l_name || ""}`.trim() || "Unnamed Client"
            const status = client.status || "inactive"
            const statusLabel = status.charAt(0).toUpperCase() + status.slice(1)
            const isActive = status?.toLowerCase() === "active"
            const age = calculateAge(client.dob)
            const totalPackages = getTotalPackages(client)
            const activePackages = getActivePackages(client)

            return (
              <div
                key={client.id}
                className="px-4 py-4 hover:bg-muted/30 transition-colors cursor-pointer"
                onClick={() => {
                  setOpenView(true)
                  setCurrentClient(client)
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs">
                        {getInitials(client.f_name || "", client.l_name || "")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-sm truncate">{fullName}</p>
                        <Badge
                          variant={isActive ? "default" : "destructive"}
                          className="text-[10px] shrink-0"
                        >
                          {statusLabel}
                        </Badge>
                      </div>
                      <div className="mt-1 space-y-1">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                          <span>{client.civil_status || "N/A"} • {client.sex || "N/A"}</span>
                          <span>•</span>
                          <span>{age !== null ? `${age} yrs` : "N/A"}</span>
                        </div>
                        {client.contact_number && (
                          <div className="flex items-center gap-1.5 text-xs">
                            <Phone className="h-3 w-3 text-muted-foreground shrink-0" />
                            <span>{client.contact_number}</span>
                          </div>
                        )}
                        {client.address && (
                          <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3 text-muted-foreground mt-0.5 shrink-0" />
                            <span className="line-clamp-2">{client.address}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2 pt-1">
                          <Badge variant="secondary" className="text-xs">
                            {totalPackages} packages
                          </Badge>
                          {activePackages > 0 && (
                            <span className="text-xs text-muted-foreground">
                              {activePackages} active
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0 mt-2" />
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

export default ClientTableList