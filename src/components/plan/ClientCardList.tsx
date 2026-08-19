// components/plan/ClientCardList.tsx

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  UserPlus,
  Inbox,
  Info,
  Package,
  Calendar,
  Phone,
  MapPin,
  User,
  Eye,
  Pencil,
  Trash2,
  Loader2,
  Ban,
  RefreshCw,
} from "lucide-react"
import * as React from "react"
import { toast } from "sonner"
import type { Client } from "@/types/plan.type"
import { updateClientStatus } from "@/services/plan.service"

interface Props {
  clients: Client[]
  setClients: React.Dispatch<React.SetStateAction<Client[]>>
  setOpenEnroll: React.Dispatch<React.SetStateAction<boolean>>
  setOpenView: React.Dispatch<React.SetStateAction<boolean>>
  setCurrentClient: React.Dispatch<React.SetStateAction<Client | null>>
  setOpenEdit: React.Dispatch<React.SetStateAction<boolean>>
  onRefresh: () => void
}

// Helper function to capitalize status
const capitalizeStatus = (status: string): 'Active' | 'Inactive' => {
  if (!status) return 'Inactive'
  const lower = status.toLowerCase()
  if (lower === 'active' || lower === 'Active') return 'Active'
  return 'Inactive'
}

const ClientCardList = ({
  clients,
  setClients,
  setOpenEnroll,
  setOpenView,
  setCurrentClient,
  setOpenEdit,
}: Props) => {
  const [statusDialogOpen, setStatusDialogOpen] = React.useState(false)
  const [clientToUpdate, setClientToUpdate] = React.useState<Client | null>(null)
  const [isUpdating, setIsUpdating] = React.useState(false)
  const [isActive, setIsActive] = React.useState(false)

  const getInitials = (f_name: string, l_name: string) => {
    if (!f_name || !l_name) return "CL"
    return `${f_name.charAt(0)}${l_name.charAt(0)}`.toUpperCase()
  }

  const handleStatusToggleClick = (client: Client) => {
    const isActive = client.status?.toLowerCase() === "active"
    setClientToUpdate(client)
    setIsActive(isActive)
    setStatusDialogOpen(true)
  }

  const handleStatusToggleConfirm = async () => {
    if (!clientToUpdate) return

    try {
      setIsUpdating(true)
      // Use lowercase for the API call (your backend expects lowercase)
      const newStatus = isActive ? "inactive" : "active"
      await updateClientStatus(clientToUpdate.id, newStatus)
      
      // Update local state with capitalized status to match Client interface
      const capitalizedStatus = capitalizeStatus(newStatus)
      setClients(prev => prev.map(c => 
        c.id === clientToUpdate.id 
          ? { ...c, status: capitalizedStatus }
          : c
      ))
      
      const fullName = `${clientToUpdate.f_name || ""} ${clientToUpdate.l_name || ""}`.trim() || "Unnamed Client"
      toast.success(`Client "${fullName}" ${isActive ? 'deactivated' : 'reactivated'} successfully`)
      setStatusDialogOpen(false)
      setClientToUpdate(null)
    } catch (error) {
      toast.error(`Failed to ${isActive ? 'deactivate' : 'reactivate'} client`)
      console.error(error)
    } finally {
      setIsUpdating(false)
    }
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
    <>
      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
        {clients.map((client) => {
          const fullName = `${client.f_name || ""} ${client.l_name || ""}`.trim() || "Unnamed Client"
          const status = client.status || "Inactive"
          const statusLabel = status.charAt(0).toUpperCase() + status.slice(1)
          const isActive = status?.toLowerCase() === "active"
          
          return (
            <Card
              key={client.id}
              className="flex flex-col border bg-card text-card-foreground transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg"
            >
              <CardHeader className="pb-2">
                <div className="flex items-start gap-4">
                  <Avatar className="h-14 w-14 shrink-0">
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {getInitials(client.f_name || "", client.l_name || "")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-lg font-semibold break-words">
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
                  <div className="shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 cursor-pointer"
                      onClick={() => {
                        setOpenView(true)
                        setCurrentClient(client)
                      }}
                    >
                      <Info className="h-4 w-4" />
                    </Button>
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
                      <a
                        href={`tel:${client.contact_number || ""}`}
                        className="text-sm font-medium break-words transition-colors hover:text-primary"
                      >
                        {client.contact_number || "N/A"}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                        Address
                      </p>
                      <p className="text-sm font-medium break-words line-clamp-1">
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
                      <p className="text-sm font-medium break-words">
                        {client.dob ? client.dob : "N/A"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                    <User className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                        Sex
                      </p>
                      <p className="text-sm font-medium break-words capitalize">
                        {client.sex || "N/A"}
                      </p>
                    </div>
                  </div>
                </div>

                {client.packages && client.packages.length > 0 && (
                  <div className="mt-3 rounded-lg bg-muted/30 p-3">
                    <p className="text-xs font-medium text-muted-foreground uppercase mb-2">
                      Active Package
                    </p>
                    {client.packages.slice(0, 1).map((pkg, index) => {
                      const servicePackage = pkg.client_package?.service_package
                      return (
                        <div key={index} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Package className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="text-sm font-medium">
                              {servicePackage?.name || "Package"}
                            </span>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            Started: {pkg.start_date ? pkg.start_date : "N/A"}
                          </span>
                        </div>
                      )
                    })}
                    {client.packages.length > 1 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        +{client.packages.length - 1} more package(s)
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-col gap-2 border-t pt-3 sm:flex-row">
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full flex-1 cursor-pointer gap-2 whitespace-nowrap"
                    onClick={() => {
                      setOpenView(true)
                      setCurrentClient(client)
                    }}
                  >
                    <Eye className="h-4 w-4 shrink-0" />
                    View
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full flex-1 cursor-pointer gap-2 whitespace-nowrap border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-950"
                    onClick={() => {
                      setOpenEdit(true)
                      setCurrentClient(client)
                    }}
                  >
                    <Pencil className="h-4 w-4 shrink-0" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant={isActive ? "outline" : "default"}
                    className={`w-full flex-1 cursor-pointer gap-2 whitespace-nowrap ${
                      isActive 
                        ? "border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
                        : "bg-green-600 hover:bg-green-700 text-white"
                    }`}
                    onClick={() => handleStatusToggleClick(client)}
                  >
                    {isActive ? (
                      <>
                        <Ban className="h-4 w-4 shrink-0" />
                        Deactivate
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4 shrink-0" />
                        Reactivate
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Status Toggle Confirmation Dialog */}
      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent className="max-w-md gap-0 overflow-hidden p-0 sm:max-w-lg">
          {/* Header */}
          <div className="border-b px-6 pt-6 pb-4">
            <DialogHeader>
              <div className="flex items-start gap-4">
                <div className="min-w-0 flex-1">
                  <DialogTitle className="text-xl font-bold tracking-tight">
                    {isActive ? 'Deactivate' : 'Reactivate'} Client
                  </DialogTitle>
                  <DialogDescription className="mt-1 text-sm text-muted-foreground">
                    Are you sure you want to {isActive ? 'deactivate' : 'reactivate'} "
                    {clientToUpdate?.f_name} {clientToUpdate?.l_name}"?
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
          </div>

          {/* Content */}
          <div className="px-6 py-5">
            <div className="rounded-lg border bg-card p-4">
              <div className="flex items-center gap-3">
                <div className={`rounded-full p-2 ${isActive ? 'bg-red-100 dark:bg-red-900/30' : 'bg-green-100 dark:bg-green-900/30'}`}>
                  {isActive ? (
                    <Ban className="h-4 w-4 text-red-600 dark:text-red-400" />
                  ) : (
                    <RefreshCw className="h-4 w-4 text-green-600 dark:text-green-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-muted-foreground">
                    You are about to {isActive ? 'deactivate' : 'reactivate'}:
                  </p>
                  <p className="truncate font-semibold">
                    {clientToUpdate?.f_name} {clientToUpdate?.l_name}
                  </p>
                </div>
              </div>

              {/* Client Stats */}
              <div className="mt-3 flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                <div className="flex items-center gap-2">
                  <Package className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    Total Packages
                  </span>
                </div>
                <span className="text-sm font-semibold">
                  {clientToUpdate?.packages?.length || 0}
                </span>
              </div>

              {/* Warning message */}
              <div className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30 px-3 py-2">
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  {isActive 
                    ? "Deactivating this client will prevent them from accessing their packages and services."
                    : "Reactivating this client will restore their access to packages and services."
                  }
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t px-6 py-4">
            <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={() => setStatusDialogOpen(false)}
                className="w-full cursor-pointer sm:w-auto"
                disabled={isUpdating}
              >
                Cancel
              </Button>
              <Button
                variant={isActive ? "destructive" : "default"}
                className={`w-full cursor-pointer gap-2 sm:w-auto ${!isActive && "bg-green-600 hover:bg-green-700"}`}
                onClick={handleStatusToggleConfirm}
                disabled={isUpdating}
              >
                {isActive ? (
                  <Ban className="h-4 w-4" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                {isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : (isActive ? "Deactivate" : "Reactivate")}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default ClientCardList