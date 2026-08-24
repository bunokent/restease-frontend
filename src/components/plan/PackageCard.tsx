// components/plan/ViewClientModal/PackageCard.tsx

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
  Gift, Heart, CreditCard, ChevronDown, ChevronRight, 
  FileText, Plus, Loader2, AlertCircle 
} from "lucide-react"
import { InvoicesTable } from "./InvoicesTable"
import type { PaymentInvoice } from "@/types/plan.type"
import { createPaymentInvoice } from "@/services/plan.service"
import { toast } from "sonner"

interface PackageCardProps {
  packageData: any
  isExpanded: boolean
  invoices: PaymentInvoice[]
  isLoadingInvoices: boolean
  selectedPackageDetailId: number | null
  onToggleInvoices: (packageDetailId: number) => void
  onRefreshInvoices: () => void
  onCreateInvoice: (packageDetailId: number) => void
}

export const PackageCard = ({
  packageData,
  isExpanded,
  invoices,
  isLoadingInvoices,
  selectedPackageDetailId,
  onToggleInvoices,
  onCreateInvoice,
  onRefreshInvoices,
}: PackageCardProps) => {

  const [isGenerating, setIsGenerating] = useState(false)

  const formatDateForDisplay = (dateString: string | null | undefined): string => {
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

  const formatCurrency = (amount: number | string): string => {
    if (!amount && amount !== 0) return "₱0.00"
    const num = typeof amount === 'string' ? parseFloat(amount.replace(/,/g, '')) : amount
    if (isNaN(num)) return "₱0.00"
    return `₱${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const getPaymentMethodDisplay = (method: string): string => {
    return method?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || "N/A"
  }

  const getPackageDisplay = (packageData: any) => {
    const servicePackage = packageData.service_package
    const detail = packageData.details?.[0] || {}
    
    return {
        name: servicePackage?.name || "Package",
        description: servicePackage?.description || "No description",
        price: servicePackage?.price || 0,
        quantity: packageData.quantity || 1,
        modeOfPayment: detail.mode_of_payment || "one_time_payment",
        paymentStatus: detail.payment_status || "pending",
        serviceStatus: detail.service_status || "pending",
        startDate: detail.service_start_date,
        endDate: detail.service_end_date,
        paymentStartDate: detail.payment_start_date,
        paymentEndDate: detail.payment_end_date,
        installmentTerm: detail.installment_term,
        totalAmount: detail.total_amount,
        amountPerInstallment: detail.amount_per_installment,
        inclusions: servicePackage?.inclusions || [],
        beneficiaries: detail.beneficiaries || [],
        remainingBalance: detail.remaining_balance,
        totalPaid: detail.total_paid,
        paymentProgress: detail.payment_progress,
        clientPackageDetailId: detail.id,
        invoices: detail.invoices || [],
    }
  }

  const pkg = getPackageDisplay(packageData)
  const packageDetailId = pkg.clientPackageDetailId

  // Check if there are pending invoices (pending or overdue)
  const hasPendingInvoices = invoices.some(inv => inv.status === 'pending' || inv.status === 'overdue')
  
  // Check if there are any paid invoices
  const hasPaidInvoices = invoices.some(inv => inv.status === 'paid')
  
  // Check if the last invoice is paid or if there are no pending invoices
  // This determines if we should show the "Generate Invoice" button
  const canGenerateInvoice = !hasPendingInvoices && pkg.remainingBalance > 0
  
  // Check if fully paid
  const isFullyPaid = pkg.remainingBalance <= 0

  // Handle automatic invoice generation
  const handleGenerateInvoice = async () => {
    if (!packageDetailId) {
      toast.error('Package detail ID not found')
      return
    }

    setIsGenerating(true)
    try {
      const invoice = await createPaymentInvoice({
        client_package_detail_id: packageDetailId,
        payment_method: 'cash', // Default payment method
        reference_number: "",
        notes: null,
      })

      toast.success(`Invoice ${invoice.inv_number} generated successfully! You can now process payment.`)
      onRefreshInvoices() // Refresh the invoices list
    } catch (error: any) {
      console.error('❌ Failed to generate invoice:', error)
      
      let errorMessage = 'Failed to generate invoice'
      
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message
      } else if (error.response?.data?.data?.message) {
        errorMessage = error.response.data.data.message
      } else if (error.message) {
        errorMessage = error.message
      }
      
      toast.error(errorMessage)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="rounded-lg border p-4 space-y-3">
      {/* Package Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h5 className="font-semibold flex items-center gap-2">
            <Gift className="h-4 w-4 text-primary shrink-0" />
            <span className="truncate">{pkg.name}</span>
          </h5>
          <p className="text-sm text-muted-foreground line-clamp-2">
            {pkg.description}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Badge variant="outline" className="whitespace-nowrap">
            <CreditCard className="h-3 w-3 mr-1" />
            {getPaymentMethodDisplay(pkg.modeOfPayment)}
          </Badge>
          <Badge 
            variant={pkg.paymentStatus === 'fully_paid' ? 'default' : pkg.paymentStatus === 'partial' ? 'secondary' : 'destructive'} 
            className="whitespace-nowrap"
          >
            {pkg.paymentStatus?.replace(/_/g, ' ') || "N/A"}
          </Badge>
        </div>
      </div>

      {/* Package Details Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <p className="text-xs text-muted-foreground">Price</p>
          <p className="text-sm font-medium">{formatCurrency(pkg.price)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Quantity</p>
          <p className="text-sm font-medium">{pkg.quantity}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Service Status</p>
          <p className="text-sm font-medium capitalize">{pkg.serviceStatus?.replace(/_/g, ' ') || "N/A"}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Installment Term</p>
          <p className="text-sm font-medium">{pkg.installmentTerm || "N/A"} Yrs</p>
        </div>
      </div>

      {/* Payment Details Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <p className="text-xs text-muted-foreground">Total Amount</p>
          <p className="text-sm font-medium">{formatCurrency(pkg.totalAmount)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Amount/Installment</p>
          <p className="text-sm font-medium">{formatCurrency(pkg.amountPerInstallment)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Total Paid</p>
          <p className="text-sm font-medium">{formatCurrency(pkg.totalPaid)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Remaining Balance</p>
          <p className="text-sm font-medium">{formatCurrency(pkg.remainingBalance)}</p>
        </div>
      </div>

      {/* Payment Dates */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">Payment Start Date</p>
          <p className="text-sm font-medium">{formatDateForDisplay(pkg.paymentStartDate)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Payment End Date</p>
          <p className="text-sm font-medium">{formatDateForDisplay(pkg.paymentEndDate)}</p>
        </div>
      </div>

      {/* Service Dates */}
      {(pkg.startDate || pkg.endDate) && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {pkg.startDate && (
            <div>
              <p className="text-xs text-muted-foreground">Service Start Date</p>
              <p className="text-sm font-medium">{formatDateForDisplay(pkg.startDate)}</p>
            </div>
          )}
          {pkg.endDate && (
            <div>
              <p className="text-xs text-muted-foreground">Service End Date</p>
              <p className="text-sm font-medium">{formatDateForDisplay(pkg.endDate)}</p>
            </div>
          )}
        </div>
      )}

      {/* Payment Progress */}
      {pkg.paymentProgress !== undefined && (
        <div className="pt-2 border-t">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs text-muted-foreground">Payment Progress</p>
            <p className="text-xs font-medium">{pkg.paymentProgress}%</p>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div 
              className="bg-primary rounded-full h-2 transition-all"
              style={{ width: `${Math.min(pkg.paymentProgress, 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Inclusions */}
      {pkg.inclusions && pkg.inclusions.length > 0 && (
        <div className="pt-2 border-t">
          <p className="text-xs text-muted-foreground mb-1.5">Inclusions:</p>
          <div className="flex flex-wrap gap-1.5">
            {pkg.inclusions.map((inclusion: any) => (
              <Badge key={inclusion.id} variant="secondary" className="text-xs">
                {inclusion.name}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Beneficiaries */}
      {pkg.beneficiaries && pkg.beneficiaries.length > 0 && (
        <div className="pt-2 border-t">
          <p className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1.5">
            <Heart className="h-3.5 w-3.5" />
            Beneficiaries ({pkg.beneficiaries.length}):
          </p>
          <div className="space-y-1.5">
            {pkg.beneficiaries.map((beneficiary: any) => (
              <div key={beneficiary.id} className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-1.5">
                <span className="text-sm font-medium truncate">{beneficiary.name}</span>
                <span className="text-xs text-muted-foreground shrink-0 ml-2">
                  {beneficiary.beneficiary_relationship || "N/A"} • {formatDateForDisplay(beneficiary.beneficiary_birthdate)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============ PAYMENT ACTIONS - UPDATED ============ */}
      <div className="pt-2 border-t">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Remaining Balance</p>
            <p className="text-sm font-semibold text-primary">
              {formatCurrency(pkg.remainingBalance || 0)}
            </p>
            {pkg.amountPerInstallment && (
              <p className="text-xs text-muted-foreground">
                Per Installment: {formatCurrency(pkg.amountPerInstallment)}
              </p>
            )}
            {/* Show pending invoice warning */}
            {hasPendingInvoices && !isFullyPaid && (
              <p className="text-xs text-amber-600 flex items-center gap-1 mt-1">
                <AlertCircle className="h-3 w-3" />
                There is a pending invoice. Complete the payment before making new invoice.
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {/* Only show Generate Invoice button if:
                1. Not fully paid
                2. No pending invoices exist
                3. Remaining balance > 0
            */}
            {canGenerateInvoice && (
              <Button
                size="sm"
                variant="outline"
                className="gap-2"
                onClick={handleGenerateInvoice}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <FileText className="h-4 w-4" />
                    Generate Invoice
                  </>
                )}
              </Button>
            )}
            {isFullyPaid && (
              <Badge variant="default" className="text-sm px-3 py-1">
                Fully Paid
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Invoices Section */}
      <div className="pt-2 border-t">
        <div className="flex items-center justify-between">
          <button
            type="button"
            className="flex items-center gap-2 text-sm font-medium hover:text-primary transition-colors"
            onClick={() => onToggleInvoices(packageDetailId)}
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
            <FileText className="h-4 w-4" />
            Invoices ({invoices.length})
          </button>
        </div>
        {isExpanded && (
          <div className="pt-3">
            {isLoadingInvoices && selectedPackageDetailId === packageDetailId ? (
              <div className="flex justify-center py-4">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <InvoicesTable 
                invoices={invoices} 
                packageDetailId={packageDetailId}
                onRefresh={onRefreshInvoices}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}