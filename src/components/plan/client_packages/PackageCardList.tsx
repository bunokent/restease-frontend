import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Package,
  CreditCard,
  FileText,
  Eye,
  Edit,
} from "lucide-react"
import type { ClientPackage, ClientPackageDetail } from "@/types/plan.type"

interface PackageCardListProps {
  packages: ClientPackage[]
  onViewPackage: (pkg: ClientPackage) => void
  onProcessPayment: (pkg: ClientPackage) => void
  onViewInvoices: (detail: ClientPackageDetail) => void
  onEditPackage?: (pkg: ClientPackage) => void
}

// Utility functions
const formatCurrency = (amount: number | string | undefined): string => {
  if (!amount) return "₱0.00"
  const num = typeof amount === 'string' ? parseFloat(amount.replace(/,/g, '')) : amount
  if (isNaN(num)) return "₱0.00"
  return `₱${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const getPaymentStatusBadgeVariant = (status: string): "default" | "destructive" | "secondary" | "outline" => {
  switch (status?.toLowerCase()) {
    case 'fully_paid':
      return 'default'
    case 'overdue':
      return 'destructive'
    case 'partial':
      return 'secondary'
    default:
      return 'outline'
  }
}

const PackageCardList = ({
  packages,
  onViewPackage,
  onProcessPayment,
  onViewInvoices,
  onEditPackage,
}: PackageCardListProps) => {
  if (!packages || packages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
        <Package className="mb-4 h-16 w-16 text-gray-400" strokeWidth={1.5} />
        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
          No Packages Found
        </h3>
        <p className="mb-6 max-w-md text-sm text-gray-500 dark:text-gray-400">
          This client doesn't have any packages yet.
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {packages.map((pkg: ClientPackage) => {
        const detail: ClientPackageDetail | undefined = pkg.details?.[0]
        
        // Use backend-calculated values if available, otherwise calculate from invoices
        const paymentPercentage: number = detail?.payment_progress ?? 0
        const remainingBalance: number = detail?.remaining_balance ?? 0
        const totalPaid: number = detail?.total_paid ?? 0
        
        return (
          <Card 
            key={pkg.id} 
            className="hover:shadow-lg transition-all hover:border-primary/50 group"
          >
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <div className="min-w-0 flex-1">
                  <CardTitle className="text-base truncate">
                    {pkg.service_package?.name || `Package ${pkg.id}`}
                  </CardTitle>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <Badge variant={pkg.status === 'active' ? 'default' : 'secondary'}>
                      {pkg.status?.toUpperCase()}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      Qty: {pkg.quantity}
                    </Badge>
                  </div>
                </div>
                {/* Edit button placed in the header */}
                {onEditPackage && (
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e: React.MouseEvent) => {
                      e.stopPropagation()
                      onEditPackage(pkg)
                    }}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {detail ? (
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Payment Status</span>
                    <Badge variant={getPaymentStatusBadgeVariant(detail.payment_status)}>
                      {detail.payment_status?.replace(/_/g, ' ').toUpperCase() || "N/A"}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Payment Progress</span>
                      <span className="font-medium">{paymentPercentage}%</span>
                    </div>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary transition-all"
                        style={{ width: `${Math.min(paymentPercentage, 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Total Amount</span>
                    <span className="font-medium">{formatCurrency(detail.total_amount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Terms</span>
                    <span className="font-medium">
                      {detail.installment_term} {detail.installment_term !> 1 ? 'Years' : 'Year'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Paid</span>
                    <span className="font-medium text-green-600">{formatCurrency(totalPaid)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Remaining Balance</span>
                    <span className="font-medium text-amber-600">
                      {formatCurrency(remainingBalance)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Mode of Payment</span>
                    <span className="capitalize">{detail.mode_of_payment?.replace(/_/g, ' ') || "N/A"}</span>
                  </div>
                  {detail.service_status && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Service Status</span>
                      <Badge variant="outline" className="capitalize">
                        {detail.service_status.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Beneficiaries</span>
                    <span className="font-medium">{detail.beneficiaries?.length || 0}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Invoices</span>
                    <span className="font-medium">{detail.payment_invoices?.length || 0}</span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No details available</p>
              )}
              <div className="mt-4 pt-3 border-t flex justify-end gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="gap-2"
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation()
                    onProcessPayment(pkg)
                  }}
                >
                  <CreditCard className="h-3 w-3" />
                  Process Payment
                </Button>
                {detail && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="gap-2"
                    onClick={(e: React.MouseEvent) => {
                      e.stopPropagation()
                      onViewInvoices(detail)
                    }}
                  >
                    <Eye className="h-3 w-3" />
                    Invoices
                  </Button>
                )}
                {/* View Package button */}
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="gap-2"
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation()
                    onViewPackage(pkg)
                  }}
                >
                  <FileText className="h-3 w-3" />
                  Details
                </Button>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

export default PackageCardList