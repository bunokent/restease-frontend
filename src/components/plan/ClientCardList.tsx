import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  UserPlus,
  Inbox,
  Package,
  Calendar,
  Phone,
  MapPin,
  User,
  Eye,
} from "lucide-react"
import * as React from "react"
import type { Client, ClientPackageDetail } from "@/types/plan.type"

interface Props {
  clients: Client[]
  setOpenEnroll: React.Dispatch<React.SetStateAction<boolean>>
  setOpenView: React.Dispatch<React.SetStateAction<boolean>>
  setOpenEdit: React.Dispatch<React.SetStateAction<boolean>>
  setCurrentClient: React.Dispatch<React.SetStateAction<Client | null>>
  onRefresh: () => void
}

const ClientCardList = ({
  clients,
  setOpenEnroll,
  setOpenView,
  setCurrentClient,
}: Props) => {
  const getInitials = (f_name: string, l_name: string) => {
    if (!f_name || !l_name) return "CL"
    return `${f_name.charAt(0)}${l_name.charAt(0)}`.toUpperCase()
  }

  // Helper to format date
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

  // Helper to get the first package detail from client packages
  const getFirstPackageDetail = (client: Client): ClientPackageDetail | null => {
    if (!client.packages || client.packages.length === 0) return null
    
    const firstPackage = client.packages[0]
    if (!firstPackage.details || firstPackage.details.length === 0) return null
    
    return firstPackage.details[0]
  }

  if (!clients || clients.length <= 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
        <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
          <Inbox className="h-12 w-12 text-blue-500 dark:text-blue-400" strokeWidth={1.5} />
        </div>
        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
          No Clients found
        </h3>
        <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
          Get started by enrolling your first client.
        </p>
        <Button
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none dark:focus:ring-offset-gray-900"
          onClick={() => setOpenEnroll(true)}
        >
          <UserPlus className="h-4 w-4" />
          Enroll New Client
        </Button>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
      {clients.map((client) => {
        const fullName = `${client.f_name || ""} ${client.l_name || ""}`.trim() || "Unnamed Client"
        const status = client.status || "inactive"
        const statusLabel = status.charAt(0).toUpperCase() + status.slice(1)
        const isActive = status?.toLowerCase() === "active"
        
        // Get the first package detail
        const packageDetail = getFirstPackageDetail(client)
        const firstPackage = client.packages?.[0]
        const servicePackage = firstPackage?.service_package
        
        return (
          <Card
            key={client.id}
            className="flex flex-col border bg-card text-card-foreground transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg cursor-pointer"
            onClick={() => {
              setOpenView(true)
              setCurrentClient(client)
            }}
          >
            <CardHeader className="pb-2">
              <div className="flex items-start gap-4">
                <Avatar className="h-14 w-14 shrink-0">
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {getInitials(client.f_name || "", client.l_name || "")}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <CardTitle className="text-lg font-semibold wrap-break-words">
                    {fullName}
                  </CardTitle>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge
                      variant={isActive ? "default" : "destructive"}
                      className="text-xs whitespace-nowrap"
                    >
                      {statusLabel}
                    </Badge>
                    <Badge variant="outline" className="text-xs whitespace-nowrap">
                      {client.civil_status || "N/A"}
                    </Badge>
                    {client.packages && client.packages.length > 0 && (
                      <Badge variant="secondary" className="text-xs whitespace-nowrap">
                        {client.packages.length} package(s)
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="flex flex-1 flex-col pt-2">
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                <div className="flex items-start gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                      Contact
                    </p>
                    <p className="text-sm font-medium wrap-break-words">
                      {client.contact_number || "N/A"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                      Address
                    </p>
                    <p className="text-sm font-medium wrap-break-words line-clamp-1">
                      {client.address || "N/A"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                      Birthdate
                    </p>
                    <p className="text-sm font-medium wrap-break-words">
                      {client.dob ? formatDate(client.dob) : "N/A"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                      Sex
                    </p>
                    <p className="text-sm font-medium wrap-break-words capitalize">
                      {client.sex || "N/A"}
                    </p>
                  </div>
                </div>
              </div>

              {packageDetail && servicePackage && (
                <div className="mt-3 rounded-lg bg-muted/30 p-3">
                  <p className="text-xs font-medium text-muted-foreground uppercase mb-2">
                    Active Package
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <Package className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="text-sm font-medium truncate">
                        {servicePackage.name || "Package"}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0 ml-2 capitalize">
                      {packageDetail.mode_of_payment?.replace(/_/g, ' ') || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-muted-foreground capitalize">
                      Service: {packageDetail.service_status?.replace(/_/g, ' ') || "N/A"}
                    </span>
                    <span className="text-xs text-muted-foreground capitalize">
                      Payment: {packageDetail.payment_status?.replace(/_/g, ' ') || "N/A"}
                    </span>
                  </div>
                </div>
              )}

              <div className="mt-4 flex gap-2 border-t pt-3">
                <Button
                  size="sm"
                  variant="default"
                  className="w-full cursor-pointer gap-2"
                  onClick={(e) => {
                    e.stopPropagation()
                    setOpenView(true)
                    setCurrentClient(client)
                  }}
                >
                  <Eye className="h-4 w-4 shrink-0" />
                  View Details
                </Button>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

export default ClientCardList