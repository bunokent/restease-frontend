import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
  Package, 
  Pencil, 
  Ban, 
  RefreshCw, 
  Loader2, 
  Users,  
  MapPin, 
  User, 
  ArrowRight,
  TrendingUp,
  CheckCircle,
  AlertTriangle
} from "lucide-react"
import { toast } from "sonner"
import { Link } from "react-router-dom"
import { useState } from "react"
import type { Client, Beneficiary, ClientPackageDetail, ClientPackage } from "@/types/plan.type"
import { updateClientStatus } from "@/services/plan.service"
import { useAuth } from "@/contexts/AuthContext";

interface Props {
  open: boolean
  client: Client | null
  onClose: () => void
  onEdit: () => void
  onSuccess?: () => void
}

const ViewClientModal = ({ open, client, onClose, onEdit, onSuccess }: Props) => {
  const [isUpdating, setIsUpdating] = useState(false)

  if (!client) return null
  const { user } = useAuth()
  const prefix = user!.active_role === "admin" ? "/admin" : "/frontdesk"

  const fullName = client.full_name || `${client.f_name || ""} ${client.l_name || ""}`.trim() || "Unnamed Client"
  const isActive = client.status?.toLowerCase() === "active"
  const statusLabel = client.status?.charAt(0).toUpperCase() + client.status?.slice(1) || "N/A"

  const getInitials = (f_name: string, l_name: string): string => {
    if (!f_name || !l_name) return "CL"
    return `${f_name.charAt(0)}${l_name.charAt(0)}`.toUpperCase()
  }

  const formatDate = (dateString: string | null | undefined): string => {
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

  const formatCurrency = (amount: number | string | undefined): string => {
    if (!amount) return "₱0.00"
    const num = typeof amount === 'string' ? parseFloat(amount.replace(/,/g, '')) : amount
    if (isNaN(num)) return "₱0.00"
    return `₱${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  // Check if any package has status not equal to 'active'
  const hasInactivePackage = (): boolean => {
    const clientWithPackages = client as Client & { packages?: ClientPackage[] }
    
    if (!clientWithPackages.packages || clientWithPackages.packages.length === 0) {
      return false
    }

    // Check if any package has status !== 'active'
    return clientWithPackages.packages.some(
      (pkg: ClientPackage) => pkg.status?.toLowerCase() !== 'active'
    )
  }

  // Determine if deactivate button should be shown (only when client has inactive package)
  const shouldShowDeactivateButton = (): boolean => {
    // Only show deactivate button if client is active AND has an inactive package
    return isActive && hasInactivePackage()
  }

  const handleStatusToggle = async () => {
    try {
      setIsUpdating(true)
      const newStatus = isActive ? "inactive" : "active"
      await updateClientStatus(client.id, newStatus)
      
      toast.success(`Client "${fullName}" ${isActive ? 'deactivated' : 'reactivated'} successfully`)
      onClose()
      if (onSuccess) {
        onSuccess()
      }
    } catch (error) {
      toast.error(`Failed to ${isActive ? 'deactivate' : 'reactivate'} client`)
      console.error(error)
    } finally {
      setIsUpdating(false)
    }
  }

  const getPaymentPercentage = (detail: ClientPackageDetail): number => {
    if (detail.payment_progress !== undefined) {
      return detail.payment_progress
    }
    const totalAmount = Number(detail.total_amount) || 0
    const totalPaid = detail.payment_invoices?.reduce((sum, inv) => sum + (Number(inv.amount_paid) || 0), 0) || 0
    if (totalAmount === 0) return 0
    return Math.round((totalPaid / totalAmount) * 100)
  }

  const getTotalPaid = (detail: ClientPackageDetail): number => {
    if (detail.total_paid !== undefined) {
      return detail.total_paid
    }
    return detail.payment_invoices?.reduce((sum, inv) => sum + (Number(inv.amount_paid) || 0), 0) || 0
  }

  const getRemainingBalance = (detail: ClientPackageDetail): number => {
    if (detail.remaining_balance !== undefined) {
      return detail.remaining_balance
    }
    const totalAmount = Number(detail.total_amount) || 0
    const totalPaid = detail.payment_invoices?.reduce((sum, inv) => sum + (Number(inv.amount_paid) || 0), 0) || 0
    return totalAmount - totalPaid
  }

  const getAllBeneficiaries = (): Beneficiary[] => {
    const allBeneficiaries: Beneficiary[] = []
    const clientWithPackages = client as Client & { packages?: ClientPackage[] }
    
    clientWithPackages.packages?.forEach((pkg: ClientPackage) => {
      pkg.details?.forEach((detail: ClientPackageDetail) => {
        if (detail.beneficiaries) {
          allBeneficiaries.push(...detail.beneficiaries)
        }
      })
    })
    
    return allBeneficiaries
  }

  const beneficiaries = getAllBeneficiaries()
  const clientWithPackages = client as Client & { packages?: ClientPackage[] }
  const hasInactive = hasInactivePackage()
  const showDeactivate = shouldShowDeactivateButton()
  const inactivePackages = clientWithPackages.packages?.filter(
    (pkg: ClientPackage) => pkg.status?.toLowerCase() !== 'active'
  ) || []

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="
        max-h-[90vh] 
        flex flex-col 
        overflow-hidden 
        p-0 sm:p-0
        w-[95vw] 
        md:w-[85vw] 
        lg:w-auto
        max-w-[95vw] 
        md:max-w-[85vw] 
        lg:max-w-5xl
        mx-auto
      ">
        {/* Header */}
        <div className="shrink-0 border-b px-4 pt-6 pb-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar className="h-14 w-14 shrink-0">
                <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                  {getInitials(client.f_name || "", client.l_name || "")}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h2 className="text-xl font-semibold tracking-tight sm:text-2xl truncate">
                  {fullName}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                  <Badge variant={isActive ? "default" : "destructive"} className="text-xs">
                    {statusLabel}
                  </Badge>
                  <span className="text-xs text-muted-foreground capitalize">{client.civil_status || "N/A"}</span>
                  <span className="text-xs text-muted-foreground capitalize">{client.sex || "N/A"}</span>
                  {client.age !== undefined && (
                    <span className="text-xs text-muted-foreground">{client.age} years old</span>
                  )}
                  {hasInactive && isActive && (
                    <Badge variant="destructive" className="text-xs bg-amber-500 hover:bg-amber-600">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      Inactive Package
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            <div className="flex mt-6 gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={onEdit}
              >
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
              {!isActive ? (
                // Reactivate button (green) - only shown when client is inactive
                <Button
                  variant="default"
                  size="sm"
                  className="gap-2 bg-green-600 hover:bg-green-700"
                  onClick={handleStatusToggle}
                  disabled={isUpdating}
                >
                  {isUpdating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4" />
                      Reactivate
                    </>
                  )}
                </Button>
              ) : showDeactivate ? (
                // Deactivate button (red) - only shown when client has inactive package
                <Button
                  variant="destructive"
                  size="sm"
                  className="gap-2 bg-red-600 hover:bg-red-700"
                  onClick={handleStatusToggle}
                  disabled={isUpdating}
                >
                  {isUpdating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Ban className="h-4 w-4" />
                      Deactivate
                    </>
                  )}
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 space-y-6">
          {/* Inactive Package Warning Banner */}
          {showDeactivate && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/30">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                    Inactive Package Detected
                  </p>
                  <p className="text-sm text-amber-700/70 dark:text-amber-400/70">
                    This client has {inactivePackages.length} inactive package(s). You can deactivate their account until this is resolved.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="rounded-lg border bg-muted/20 p-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Package className="h-4 w-4" />
                <span className="text-xs font-medium">Total Packages</span>
              </div>
              <p className="text-xl font-bold mt-1">{clientWithPackages.packages?.length || 0}</p>
            </div>
            <div className="rounded-lg border bg-muted/20 p-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Users className="h-4 w-4" />
                <span className="text-xs font-medium">Beneficiaries</span>
              </div>
              <p className="text-xl font-bold mt-1">{beneficiaries.length}</p>
            </div>
            <div className="rounded-lg border bg-muted/20 p-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <CheckCircle className="h-4 w-4" />
                <span className="text-xs font-medium">Active Packages</span>
              </div>
              <p className="text-xl font-bold mt-1">
                {clientWithPackages.packages?.filter(p => p.status === 'active').length || 0}
              </p>
            </div>
            <div className="rounded-lg border bg-muted/20 p-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <TrendingUp className="h-4 w-4" />
                <span className="text-xs font-medium">Status</span>
              </div>
              <Badge variant={isActive ? "default" : "secondary"} className="mt-1">
                {isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>

          {/* Client Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <User className="h-4 w-4" />
                Personal Information
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Full Name</span>
                  <span className="font-medium">{fullName}</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Birthdate</span>
                  <span className="font-medium">{formatDate(client.dob)}</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Age</span>
                  <span className="font-medium">{client.age || 'N/A'} years old</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Sex</span>
                  <span className="font-medium capitalize">{client.sex || "N/A"}</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Civil Status</span>
                  <span className="font-medium capitalize">{client.civil_status || "N/A"}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Contact Information
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Address</span>
                  <span className="font-medium text-right">{client.address || "N/A"}</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Contact Number</span>
                  <span className="font-medium">{client.contact_number || "N/A"}</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-medium">{client.email || "N/A"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Beneficiaries */}
          {beneficiaries.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Users className="h-4 w-4" />
                Beneficiaries ({beneficiaries.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {beneficiaries.map((beneficiary: Beneficiary) => (
                  <div key={beneficiary.id} className="rounded-lg border p-3 bg-muted/20">
                    <p className="font-medium text-sm">{beneficiary.name}</p>
                    <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
                      <span>Relationship: {beneficiary.beneficiary_relationship}</span>
                      <span>Birthdate: {formatDate(beneficiary.beneficiary_birthdate)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Packages Section */}
          {clientWithPackages.packages && clientWithPackages.packages.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Packages ({clientWithPackages.packages.length})
                </h4>
                <Link to={`${prefix}/clients/${client.id}/packages`}>
                  <Button variant="default" size="sm" className="gap-2 bg-blue-600 hover:bg-blue-700">
                    <Package className="h-3.5 w-3.5" />
                    Manage Packages
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
              
              <div className="grid grid-cols-1 gap-3">
                {clientWithPackages.packages.map((pkg: ClientPackage, index: number) => {
                  const detail = pkg.details?.[0]
                  const paymentPercentage = detail ? getPaymentPercentage(detail) : 0
                  const totalPaid = detail ? getTotalPaid(detail) : 0
                  const remainingBalance = detail ? getRemainingBalance(detail) : 0
                  const isPackageActive = pkg.status?.toLowerCase() === 'active'
                  
                  return (
                    <div 
                      key={pkg.id || index}
                      className={`rounded-lg border p-4 transition-all ${
                        !isPackageActive 
                          ? 'border-amber-300 bg-amber-50/50 dark:border-amber-700 dark:bg-amber-950/20' 
                          : 'hover:border-primary/50 bg-muted/5'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-muted-foreground shrink-0" />
                            <span className="font-medium truncate">
                              {pkg.service_package?.name || `Package ${index + 1}`}
                            </span>
                            <Badge 
                              variant={isPackageActive ? 'default' : 'destructive'} 
                              className="text-xs shrink-0"
                            >
                              {pkg.status?.toUpperCase() || 'UNKNOWN'}
                            </Badge>
                          </div>
                          {pkg.service_package?.description && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                              {pkg.service_package.description}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-3 mt-1 text-xs text-muted-foreground">
                            <span>Quantity: {pkg.quantity}</span>
                            {detail && (
                              <>
                                <span>Payment: {detail.mode_of_payment?.replace(/_/g, ' ') || "N/A"}</span>
                                <span>Service: {detail.service_status?.replace(/_/g, ' ') || "N/A"}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4 shrink-0">
                          {detail && (
                            <div className="text-right">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium">
                                  {paymentPercentage}% Paid
                                </span>
                                <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full transition-all ${
                                      !isPackageActive ? 'bg-amber-500' : 'bg-primary'
                                    }`}
                                    style={{ width: `${Math.min(paymentPercentage, 100)}%` }}
                                  />
                                </div>
                              </div>
                              <div className="flex gap-2 text-xs mt-1">
                                <span className="text-green-600">Paid: {formatCurrency(totalPaid)}</span>
                                <span className="text-amber-600">Remaining: {formatCurrency(remainingBalance)}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {isActive ? "Client has access to all services" : "Client access is restricted"}
              </span>
              {showDeactivate && (
                <Badge variant="destructive" className="text-xs bg-amber-500 hover:bg-amber-600">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Action Required: Inactive Package
                </Badge>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default ViewClientModal