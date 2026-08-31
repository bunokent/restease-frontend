import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import type { ClientPackage } from "@/types/plan.type"

interface PackageDetailsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedPackage: ClientPackage | null
  formatDate: (dateString: string | null | undefined) => string
  formatCurrency: (amount: number | string | undefined) => string
}

const PackageDetailsModal = ({
  open,
  onOpenChange,
  selectedPackage,
  formatDate,
  formatCurrency,
}: PackageDetailsModalProps) => {
  if (!selectedPackage) return null

  const pkgDetail = selectedPackage.details?.[0]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="
        max-h-[90vh] 
        overflow-y-auto
        w-[95vw] 
        sm:w-[90vw] 
        md:w-[85vw] 
        lg:w-auto
        max-w-[95vw] 
        sm:max-w-[90vw] 
        md:max-w-[85vw] 
        lg:max-w-4xl
        mx-auto
      ">
        <DialogHeader>
          <DialogTitle>Package Details</DialogTitle>
          <DialogDescription>
            {selectedPackage.service_package?.name}
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Package Name</p>
                <p className="font-medium">{selectedPackage.service_package?.name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Description</p>
                <p className="font-medium">{selectedPackage.service_package?.description}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Quantity</p>
                <p className="font-medium">{selectedPackage.quantity}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <Badge variant={selectedPackage.status === 'active' ? 'default' : 'secondary'}>
                  {selectedPackage.status?.toUpperCase()}
                </Badge>
              </div>
            </div>

            {pkgDetail && (
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-3">Payment Details</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-muted/20 p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">Total Amount</p>
                    <p className="font-semibold">{formatCurrency(pkgDetail.total_amount)}</p>
                  </div>
                  <div className="bg-muted/20 p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">Paid</p>
                    <p className="font-semibold text-green-600">
                      {formatCurrency(pkgDetail.total_paid || 0)}
                    </p>
                  </div>
                  <div className="bg-muted/20 p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">Remaining</p>
                    <p className="font-semibold text-amber-600">
                      {formatCurrency(pkgDetail.remaining_balance || 0)}
                    </p>
                  </div>
                  <div className="bg-muted/20 p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">Progress</p>
                    <p className="font-semibold">{pkgDetail.payment_progress || 0}%</p>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <div className="bg-muted/20 p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">Mode of Payment</p>
                    <p className="font-medium capitalize">{pkgDetail.mode_of_payment?.replace(/_/g, ' ')}</p>
                  </div>
                  <div className="bg-muted/20 p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">Service Status</p>
                    <p className="font-medium capitalize">{pkgDetail.service_status?.replace(/_/g, ' ')}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Inclusions */}
            {selectedPackage.service_package?.inclusions && 
              selectedPackage.service_package.inclusions.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-3">
                  Inclusions ({selectedPackage.service_package.inclusions.length})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedPackage.service_package.inclusions.map((inclusion) => (
                    <div key={inclusion.id} className="bg-muted/20 p-3 rounded-lg">
                      <p className="font-medium text-sm">{inclusion.name}</p>
                      <p className="text-xs text-muted-foreground">{inclusion.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Beneficiaries */}
            {pkgDetail?.beneficiaries && pkgDetail.beneficiaries.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-3">
                  Beneficiaries ({pkgDetail.beneficiaries.length})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {pkgDetail.beneficiaries.map((beneficiary) => (
                    <div key={beneficiary.id} className="bg-muted/20 p-3 rounded-lg">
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
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default PackageDetailsModal