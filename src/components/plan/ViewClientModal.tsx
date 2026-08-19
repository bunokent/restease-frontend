import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  User,
  Phone,
  Calendar,
  MapPin,
  Package,
  Heart,
  CreditCard,
  Gift,
} from "lucide-react"
import type { Client } from "@/types/plan.type"

interface Props {
  open: boolean
  client: Client | null
  onClose: () => void
}

// Helper function to format date for display
const formatDateForDisplay = (dateString: string): string => {
  if (!dateString) return "N/A"
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return dateString
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    })
  } catch {
    return dateString
  }
}

const ViewClientModal = ({ open, client, onClose }: Props) => {
  if (!client) return null

  const getInitials = (f_name: string, l_name: string) => {
    if (!f_name || !l_name) return "CL"
    return `${f_name.charAt(0)}${l_name.charAt(0)}`.toUpperCase()
  }

  const fullName = `${client.f_name || ""} ${client.l_name || ""}`.trim() || "Unnamed Client"

  console.log(client)

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl! max-h-[90vh] flex flex-col overflow-hidden p-0 sm:p-0">
        {/* Header */}
        <div className="shrink-0 border-b px-4 pt-6 pb-2 sm:px-6">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                  {getInitials(client.f_name || "", client.l_name || "")}
                </AvatarFallback>
              </Avatar>
              <div>
                <DialogTitle className="text-xl font-semibold tracking-tight sm:text-2xl">
                  {fullName}
                </DialogTitle>
                <div className="flex items-center gap-2 mt-0.5">
                  <Badge variant={client.status === "Active" ? "default" : "destructive"} className="text-xs">
                    {client.status?.charAt(0).toUpperCase() + client.status?.slice(1) || "N/A"}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{client.civil_status || "N/A"}</span>
                </div>
              </div>
            </div>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 space-y-6">
          {/* Personal Information */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <User className="h-4 w-4" />
              Personal Information
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-lg border p-3">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground uppercase">Sex</p>
                  <p className="text-sm font-medium capitalize">{client.sex || "N/A"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-lg border p-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground uppercase">Date of Birth</p>
                  <p className="text-sm font-medium">{formatDateForDisplay(client.dob)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-lg border p-3 sm:col-span-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground uppercase">Address</p>
                  <p className="text-sm font-medium">{client.address || "N/A"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-lg border p-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground uppercase">Contact Number</p>
                  <p className="text-sm font-medium">{client.contact_number || "N/A"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Packages */}
          {client.packages && client.packages.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Package className="h-4 w-4" />
                Packages ({client.packages.length})
              </h4>
              <div className="space-y-3">
                {client.packages.map((pkg, index) => {
                  const servicePackage = pkg.client_package?.service_package
                  return (
                    <div key={index} className="rounded-lg border p-4 space-y-3">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <h5 className="font-semibold flex items-center gap-2">
                            <Gift className="h-4 w-4 text-primary" />
                            {servicePackage?.name || "Package"}
                          </h5>
                          <p className="text-sm text-muted-foreground">{servicePackage?.description || "No description"}</p>
                        </div>
                        <Badge variant="outline" className="whitespace-nowrap">
                          <CreditCard className="h-3 w-3 mr-1" />
                          {pkg.mode_of_payment?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || "N/A"}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div>
                          <p className="text-xs text-muted-foreground">Price</p>
                          <p className="text-sm font-medium">₱{servicePackage?.price?.toLocaleString() || "0"}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Quantity</p>
                          <p className="text-sm font-medium">{pkg.client_package?.quantity || "N/A"}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Start</p>
                          <p className="text-sm font-medium">{formatDateForDisplay(pkg.start_date)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">End</p>
                          <p className="text-sm font-medium">{formatDateForDisplay(pkg.end_date)}</p>
                        </div>
                      </div>

                      {servicePackage?.inclusions && servicePackage.inclusions.length > 0 && (
                        <div className="pt-2 border-t">
                          <p className="text-xs text-muted-foreground mb-1.5">Inclusions:</p>
                          <div className="flex flex-wrap gap-1.5">
                            {servicePackage.inclusions.map((inclusion) => (
                              <Badge key={inclusion.id} variant="secondary" className="text-xs">
                                {inclusion.name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {pkg.beneficiaries && pkg.beneficiaries.length > 0 && (
                        <div className="pt-2 border-t">
                          <p className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1.5">
                            <Heart className="h-3.5 w-3.5" />
                            Beneficiaries:
                          </p>
                          <div className="space-y-1.5">
                            {pkg.beneficiaries.map((beneficiary) => (
                              <div key={beneficiary.id} className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-1.5">
                                <span className="text-sm font-medium">{beneficiary.name}</span>
                                <span className="text-xs text-muted-foreground">
                                  {beneficiary.relationship} • {formatDateForDisplay(beneficiary.birthdate)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default ViewClientModal