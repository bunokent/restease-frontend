import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ClientPackage, ClientPackageDetail, PaymentInvoice } from "@/types/plan.type"

interface InvoicesModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedDetail: ClientPackageDetail | null
  packages: ClientPackage[]
  formatDate: (dateString: string | null | undefined) => string
  formatCurrency: (amount: number | string | undefined) => string
}

const InvoicesModal = ({
  open,
  onOpenChange,
  selectedDetail,
  packages,
  formatDate,
  formatCurrency,
}: InvoicesModalProps) => {
  if (!selectedDetail) return null

  // Find the package name from the selected detail
  const packageName = packages.find(
    (p) => p.details?.some((d) => d.id === selectedDetail.id)
  )?.service_package?.name

  // Use payment_invoices instead of invoices
  const invoices = selectedDetail.payment_invoices || []

  console.log(selectedDetail)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl! max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Payment Invoices</DialogTitle>
          <DialogDescription>
            Package: {packageName || 'N/A'}
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-muted/20 p-3 rounded-lg">
              <p className="text-xs text-muted-foreground">Total Amount</p>
              <p className="text-lg font-semibold">{formatCurrency(selectedDetail.total_amount)}</p>
            </div>
            <div className="bg-muted/20 p-3 rounded-lg">
              <p className="text-xs text-muted-foreground">Total Paid</p>
              <p className="text-lg font-semibold text-green-600">
                {formatCurrency(selectedDetail.total_paid || 0)}
              </p>
            </div>
            <div className="bg-muted/20 p-3 rounded-lg">
              <p className="text-xs text-muted-foreground">Remaining Balance</p>
              <p className="text-lg font-semibold text-amber-600">
                {formatCurrency(selectedDetail.remaining_balance || 0)}
              </p>
            </div>
            <div className="bg-muted/20 p-3 rounded-lg">
              <p className="text-xs text-muted-foreground">Payment Progress</p>
              <p className="text-lg font-semibold">{selectedDetail.payment_progress || 0}%</p>
            </div>
          </div>

          {/* Invoices Table */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Installment</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Amount Due</TableHead>
                <TableHead>Amount Paid</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment Method</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.length > 0 ? (
                invoices.map((invoice: PaymentInvoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium">{invoice.inv_number}</TableCell>
                    <TableCell>{invoice.installment_number}</TableCell>
                    <TableCell>{formatDate(invoice.due_date)}</TableCell>
                    <TableCell>{formatCurrency(invoice.amount_due)}</TableCell>
                    <TableCell>{formatCurrency(invoice.amount_paid)}</TableCell>
                    <TableCell>
                      <Badge 
                        variant={
                          invoice.status === 'paid' ? 'default' : 
                          invoice.status === 'overdue' ? 'destructive' : 
                          'secondary'
                        }
                      >
                        {invoice.status?.toUpperCase()}
                        {invoice.is_overdue && ' (Overdue)'}
                      </Badge>
                    </TableCell>
                    <TableCell className="capitalize">{invoice.payment_method || 'N/A'}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                    No invoices found for this package
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default InvoicesModal