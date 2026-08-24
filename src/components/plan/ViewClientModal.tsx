// components/plan/ViewClientModal/index.tsx

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Package, Pencil, Ban, RefreshCw, Loader2 } from "lucide-react"
import { toast } from "sonner"
import type { Client, PaymentInvoice, ClientPackage, ClientPackageDetail } from "@/types/plan.type"
import { updateClientStatus, fetchPaymentInvoices, fetchClientById } from "@/services/plan.service"
import { ClientInfo } from "./ClientInfo"
import { PackageCard } from "./PackageCard"

interface Props {
  open: boolean
  client: Client | null
  onClose: () => void
  onEdit: () => void
  onSuccess?: () => void
}

// Type for the actual API response structure
type ApiClientPackage = ClientPackage & {
  details?: ClientPackageDetail[];
}

const ViewClientModal = ({ open, client, onClose, onEdit, onSuccess }: Props) => {
  // ALL HOOKS MUST BE DECLARED BEFORE ANY EARLY RETURN
  const [isUpdating, setIsUpdating] = useState(false)
  const [showCreateInvoice, setShowCreateInvoice] = useState(false)
  const [selectedPackageDetailId, setSelectedPackageDetailId] = useState<number | null>(null)
  const [selectedAmountPerInstallment, setSelectedAmountPerInstallment] = useState<number>(0)
  const [selectedRemainingBalance, setSelectedRemainingBalance] = useState<number>(0)
  
  // Cache invoices by package detail ID
  const [invoicesCache, setInvoicesCache] = useState<Record<number, PaymentInvoice[]>>({})
  const [isLoadingInvoices, setIsLoadingInvoices] = useState<Record<number, boolean>>({})
  const [showInvoices, setShowInvoices] = useState<Record<number, boolean>>({})
  
  // Store the current client data to refresh it
  const [currentClient, setCurrentClient] = useState<Client | null>(client)

  // Update currentClient when client prop changes
  useEffect(() => {
    setCurrentClient(client)
  }, [client])

  // Auto-expand and fetch invoices when modal opens
  useEffect(() => {
    if (open && currentClient) {
      // Cast client to access packages with details
      const clientWithPackages = currentClient as Client & {
        packages?: ApiClientPackage[]
      }
      
      // Get all package details from all packages
      const packageDetails: ClientPackageDetail[] = []
      clientWithPackages.packages?.forEach(pkg => {
        if (pkg.details) {
          packageDetails.push(...pkg.details)
        }
      })
      
      // Expand all packages and fetch their invoices
      const newExpanded: Record<number, boolean> = {}
      packageDetails.forEach((detail) => {
        if (detail?.id) {
          newExpanded[detail.id] = true
          // Only fetch if not already cached
          if (!invoicesCache[detail.id]) {
            fetchInvoicesForPackage(detail.id)
          }
        }
      })
      setShowInvoices(newExpanded)
    }
  }, [open, currentClient])

  const fetchInvoicesForPackage = async (packageDetailId: number) => {
    if (isLoadingInvoices[packageDetailId] || invoicesCache[packageDetailId]) {
      return
    }

    setIsLoadingInvoices(prev => ({ ...prev, [packageDetailId]: true }))
    try {
      const data = await fetchPaymentInvoices(packageDetailId)
      setInvoicesCache(prev => ({ ...prev, [packageDetailId]: data }))
    } catch (error) {
      toast.error('Failed to load invoices')
      console.error(error)
    } finally {
      setIsLoadingInvoices(prev => ({ ...prev, [packageDetailId]: false }))
    }
  }

  // REFRESH INVOICES - Fetches fresh data from the server
  const handleRefreshInvoices = async (packageDetailId?: number) => {
    if (!currentClient) return

    try {
      // Fetch the latest client data from the server
      const updatedClient = await fetchClientById(currentClient.id)
      setCurrentClient(updatedClient)

      // If a specific package detail ID is provided, refresh its invoices
      if (packageDetailId) {
        // Clear the cache for this package to force a refresh
        setInvoicesCache(prev => {
          const newCache = { ...prev }
          delete newCache[packageDetailId]
          return newCache
        })
        // Fetch fresh invoices
        await fetchInvoicesForPackage(packageDetailId)
      } else {
        // Refresh all invoices by clearing cache and refetching
        const clientWithPackages = updatedClient as Client & {
          packages?: ApiClientPackage[]
        }
        
        const packageDetails: ClientPackageDetail[] = []
        clientWithPackages.packages?.forEach(pkg => {
          if (pkg.details) {
            packageDetails.push(...pkg.details)
          }
        })

        // Clear all caches
        setInvoicesCache({})
        
        // Refetch all invoices
        for (const detail of packageDetails) {
          if (detail?.id) {
            await fetchInvoicesForPackage(detail.id)
          }
        }
      }

      // Call onSuccess callback if provided to refresh parent data
      if (onSuccess) {
        onSuccess()
      }
    } catch (error) {
      console.error('Failed to refresh invoices:', error)
      toast.error('Failed to refresh invoice data')
    }
  }

  // EARLY RETURN AFTER ALL HOOKS
  if (!currentClient) return null

  // Cast client for use in the component
  const clientWithPackages = currentClient as Client & {
    packages?: ApiClientPackage[]
  }

  const fullName = `${currentClient.f_name || ""} ${currentClient.l_name || ""}`.trim() || "Unnamed Client"
  const isActive = currentClient.status?.toLowerCase() === "active"

  const handleStatusToggle = async () => {
    if (!currentClient) return

    try {
      setIsUpdating(true)
      const newStatus = isActive ? "inactive" : "active"
      await updateClientStatus(currentClient.id, newStatus)
      
      // Update the local client data
      setCurrentClient({
        ...currentClient,
        status: newStatus
      })
      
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

  const toggleInvoices = (packageDetailId: number) => {
    setShowInvoices(prev => ({
      ...prev,
      [packageDetailId]: !prev[packageDetailId]
    }))
    
    if (!invoicesCache[packageDetailId]) {
      setSelectedPackageDetailId(packageDetailId)
      fetchInvoicesForPackage(packageDetailId)
    }
  }

  const handleCreateInvoice = (packageDetailId: number) => {
    let amountPerInstallment = 0
    let remainingBalance = 0
    
    clientWithPackages.packages?.forEach(pkg => {
      pkg.details?.forEach((detail: ClientPackageDetail) => {
        if (detail.id === packageDetailId) {
          amountPerInstallment = detail.amount_per_installment 
            ? Number(detail.amount_per_installment) 
            : Number(detail.total_amount) || 0
          
          const totalPaid = detail.invoices?.reduce((sum, inv) => sum + (inv.amount_paid || 0), 0) || 0
          remainingBalance = Number(detail.total_amount) - totalPaid
        }
      })
    })
    
    setSelectedPackageDetailId(packageDetailId)
    setSelectedAmountPerInstallment(amountPerInstallment)
    setSelectedRemainingBalance(remainingBalance)
    setShowCreateInvoice(true)
  }

  const getInitials = (f_name: string, l_name: string): string => {
    if (!f_name || !l_name) return "CL"
    return `${f_name.charAt(0)}${l_name.charAt(0)}`.toUpperCase()
  }

  const statusLabel = currentClient.status?.charAt(0).toUpperCase() + currentClient.status?.slice(1) || "N/A"

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-5xl! max-h-[95vh] flex flex-col overflow-hidden p-0 sm:p-0">
          {/* Header */}
          <div className="shrink-0 border-b px-4 pt-6 pb-4 sm:px-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar className="h-12 w-12 shrink-0">
                  <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                    {getInitials(currentClient.f_name || "", currentClient.l_name || "")}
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
                    <span className="text-xs text-muted-foreground capitalize">{currentClient.civil_status || "N/A"}</span>
                    <span className="text-xs text-muted-foreground capitalize">{currentClient.sex || "N/A"}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 space-y-6">
            <ClientInfo client={currentClient} />
            
            {clientWithPackages.packages && clientWithPackages.packages.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Packages ({clientWithPackages.packages.length})
                </h4>
                <div className="space-y-3">
                  {clientWithPackages.packages.map((pkgData: ApiClientPackage, index: number) => {
                    const detail = pkgData.details?.[0] || null
                    const packageDetailId = detail?.id || null
                    const isExpanded = packageDetailId ? showInvoices[packageDetailId] || false : false
                    const invoices = packageDetailId ? invoicesCache[packageDetailId] || [] : []
                    const isLoading = packageDetailId ? isLoadingInvoices[packageDetailId] || false : false
                    
                    return (
                      <PackageCard
                        key={index}
                        packageData={pkgData}
                        isExpanded={isExpanded}
                        invoices={invoices}
                        isLoadingInvoices={isLoading}
                        selectedPackageDetailId={selectedPackageDetailId}
                        onToggleInvoices={toggleInvoices}
                        onCreateInvoice={handleCreateInvoice}
                        onRefreshInvoices={() => handleRefreshInvoices(packageDetailId || undefined)}
                      />
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="shrink-0 border-t px-4 py-4 sm:px-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Badge variant={isActive ? "default" : "secondary"} className="text-xs">
                  {isActive ? "Active" : "Inactive"}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {isActive ? "Client has access to all services" : "Client access is restricted"}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full sm:w-auto cursor-pointer gap-2 border-amber-200 text-amber-600 hover:bg-amber-50 hover:text-amber-700 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-950"
                  onClick={onEdit}
                >
                  <Pencil className="h-4 w-4" />
                  Edit Client
                </Button>
                <Button
                  variant={isActive ? "outline" : "default"}
                  size="sm"
                  className={`w-full sm:w-auto cursor-pointer gap-2 ${
                    isActive 
                      ? "border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
                      : "bg-green-600 hover:bg-green-700 text-white"
                  }`}
                  onClick={handleStatusToggle}
                  disabled={isUpdating}
                >
                  {isUpdating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : isActive ? (
                    <>
                      <Ban className="h-4 w-4" />
                      Deactivate
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4" />
                      Reactivate
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default ViewClientModal