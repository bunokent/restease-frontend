import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { ChevronDown, ChevronUp } from "lucide-react"
import { cn } from "@/lib/utils"
import type {
  ClientPackage,
  ClientPackageDetail,
  ConsolidatedPaymentInvoice,
  PaymentInvoice,
} from "@/types/plan.type"

interface InvoicesModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedDetail: ClientPackageDetail | null
  packages: ClientPackage[]
  formatDate: (dateString: string | null | undefined) => string
  formatCurrency: (amount: number | string | undefined) => string
}

interface InvoiceCardProps {
  invoice: PaymentInvoice
  formatDate: (dateString: string | null | undefined) => string
  formatCurrency: (amount: number | string | undefined) => string
}

type InvoiceFilter = "all" | "monthly" | "consolidated"

const byInstallment = (a: PaymentInvoice, b: PaymentInvoice) =>
  (a.installment_number ?? 0) - (b.installment_number ?? 0)

const InvoiceCard = ({
  invoice,
  formatDate,
  formatCurrency,
}: InvoiceCardProps) => {
  const isConsolidated = !!invoice.consolidated_payment_invoice_id

  return (
    <div
      title={invoice.paid_at ? `Paid at ${formatDate(invoice.paid_at)}` : undefined}
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border px-3 py-2",
        isConsolidated
          ? "border-primary/30 bg-primary/5"
          : "border-border bg-muted/40"
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
        <span className="truncate text-xs font-semibold">
          {invoice.inv_number}
        </span>
        {isConsolidated && (
          <Badge variant="outline" className="px-4 py-0 text-xs">
            Consolidated
          </Badge>
        )}
        <span className="text-xs text-muted-foreground">
          {[
            `Installment ${invoice.installment_number}`,
            invoice.payment_method,
            invoice.paid_at && formatDate(invoice.paid_at),
          ]
            .filter(Boolean)
            .join(" • ")}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
        <span className="tabular-nums">
          <span className="text-muted-foreground">Due </span>
          {formatCurrency(invoice.amount_due)}
        </span>
        <span className="font-semibold text-emerald-600 tabular-nums dark:text-emerald-500">
          Paid {formatCurrency(invoice.amount_paid)}
        </span>
        <span className="text-muted-foreground">{formatDate(invoice.due_date)}</span>
        <Badge
          variant={
            invoice.status === "paid"
              ? "default"
              : invoice.status === "overdue"
                ? "destructive"
                : "secondary"
          }
          className="px-1.5 py-0 text-[10px]"
        >
          {invoice.status?.toUpperCase()}
          {invoice.is_overdue && " (Overdue)"}
        </Badge>
      </div>
    </div>
  )
}

const InvoicesModal = ({
  open,
  onOpenChange,
  selectedDetail,
  packages,
  formatDate,
  formatCurrency,
}: InvoicesModalProps) => {
  // Hooks must run on every render - this component is mounted even while no
  // detail is selected, so they have to come before the early return below.
  const [expandedConsolidatedIds, setExpandedConsolidatedIds] = useState<
    Set<number>
  >(new Set())
  const [invoiceFilter, setInvoiceFilter] = useState<InvoiceFilter>("all")

  const toggleConsolidated = (id: number) => {
    setExpandedConsolidatedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  if (!selectedDetail) return null

  // Find the package name from the selected detail
  const packageName = packages.find(
    (p) => p.details?.some((d) => d.id === selectedDetail.id)
  )?.service_package?.name

  const invoices = selectedDetail.payment_invoices || []
  const consolidatedInvoices = selectedDetail.consolidated_payment_invoices || []

  const standaloneInvoices = invoices
    .filter((invoice: PaymentInvoice) => !invoice.consolidated_payment_invoice_id)
    .sort(byInstallment)

  // Newest receipt first.
  const sortedConsolidatedInvoices = [...consolidatedInvoices].sort((a, b) => {
    const timeA = new Date(a.paid_at ?? a.created_at ?? "").getTime()
    const timeB = new Date(b.paid_at ?? b.created_at ?? "").getTime()
    return (Number.isFinite(timeB) ? timeB : 0) - (Number.isFinite(timeA) ? timeA : 0)
  })

  const getConsolidatedChildren = (
    consolidated: ConsolidatedPaymentInvoice
  ): PaymentInvoice[] => {
    const children = consolidated.payment_invoices?.length
      ? consolidated.payment_invoices
      : invoices.filter(
          (invoice: PaymentInvoice) =>
            invoice.consolidated_payment_invoice_id === consolidated.id
        )
    return [...children].sort(byInstallment)
  }

  const filterOptions: { value: InvoiceFilter; label: string; count: number }[] = [
    {
      value: "all",
      label: "All",
      count: standaloneInvoices.length + consolidatedInvoices.length,
    },
    { value: "monthly", label: "Monthly", count: standaloneInvoices.length },
    { value: "consolidated", label: "Consolidated", count: consolidatedInvoices.length },
  ]

  const showMonthly = invoiceFilter === "all" || invoiceFilter === "monthly"
  const showConsolidated = invoiceFilter === "all" || invoiceFilter === "consolidated"
  const isEmpty =
    invoiceFilter === "monthly"
      ? standaloneInvoices.length === 0
      : invoiceFilter === "consolidated"
        ? consolidatedInvoices.length === 0
        : standaloneInvoices.length === 0 && consolidatedInvoices.length === 0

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
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            <div className="rounded-lg bg-muted/20 p-2.5">
              <p className="text-xs text-muted-foreground">Total Amount</p>
              <p className="text-base font-semibold sm:text-lg">{formatCurrency(selectedDetail.total_amount)}</p>
            </div>
            <div className="rounded-lg bg-muted/20 p-2.5">
              <p className="text-xs text-muted-foreground">Total Paid</p>
              <p className="text-base font-semibold text-green-600 sm:text-lg">
                {formatCurrency(selectedDetail.total_paid || 0)}
              </p>
            </div>
            <div className="rounded-lg bg-muted/20 p-2.5">
              <p className="text-xs text-muted-foreground">Remaining Balance</p>
              <p className="text-base font-semibold text-amber-600 sm:text-lg">
                {formatCurrency(selectedDetail.remaining_balance || 0)}
              </p>
            </div>
            <div className="rounded-lg bg-muted/20 p-2.5">
              <p className="text-xs text-muted-foreground">Payment Progress</p>
              <p className="text-base font-semibold sm:text-lg">{selectedDetail.payment_progress || 0}%</p>
            </div>
          </div>

          {/* Filter */}
          <div
            role="tablist"
            aria-label="Filter invoices"
            className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1"
          >
            {filterOptions.map((option) => {
              const selected = invoiceFilter === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setInvoiceFilter(option.value)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors",
                    selected
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {option.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                      selected
                        ? "bg-primary/10 text-primary"
                        : "bg-background/70 text-muted-foreground"
                    )}
                  >
                    {option.count}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Monthly invoices paid on their own, oldest installment first */}
          {showMonthly && standaloneInvoices.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Monthly invoices</h3>
              <div className="space-y-1.5">
                {standaloneInvoices.map((invoice: PaymentInvoice) => (
                  <InvoiceCard
                    key={invoice.id}
                    invoice={invoice}
                    formatDate={formatDate}
                    formatCurrency={formatCurrency}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Advance payments: one clickable card per consolidated receipt.
              Clicking the header toggles the breakdown of child invoices. */}
          {showConsolidated && sortedConsolidatedInvoices.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Consolidated invoices</h3>
              <div className="space-y-2">
                {sortedConsolidatedInvoices.map(
                  (consolidated: ConsolidatedPaymentInvoice) => {
                    const children = getConsolidatedChildren(consolidated)
                    const months = consolidated.installment_numbers?.length
                      ? [...consolidated.installment_numbers].sort((a, b) => a - b)
                      : undefined
                    const isExpanded = expandedConsolidatedIds.has(consolidated.id)

                    return (
                      <div
                        key={consolidated.id}
                        className="space-y-2 rounded-xl border border-primary/30 bg-primary/5 p-3"
                      >
                        <div
                          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 cursor-pointer select-none"
                          role="button"
                          tabIndex={0}
                          onClick={() => toggleConsolidated(consolidated.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault()
                              toggleConsolidated(consolidated.id)
                            }
                          }}
                        >
                          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="truncate text-xs font-semibold">
                              {consolidated.inv_number}
                            </span>
                            <Badge variant="outline" className="px-2 py-0 text-[11px]">
                              Consolidated
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {months
                                ? `Installments ${months.join(", ")}`
                                : `${consolidated.installment_count} installment(s)`}
                              {" · "}
                              {formatDate(consolidated.paid_at)}
                            </span>
                          </div>
                          <div className="flex items-center gap-x-2">
                            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-500">
                              {formatCurrency(consolidated.amount_paid)}
                            </span>
                            {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="space-y-1.5">
                            {children.map((invoice: PaymentInvoice) => (
                              <InvoiceCard
                                key={invoice.id}
                                invoice={invoice}
                                formatDate={formatDate}
                                formatCurrency={formatCurrency}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  }
                )}
              </div>
            </div>
          )}

          {isEmpty && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {invoiceFilter === "monthly"
                ? "No monthly invoices found"
                : invoiceFilter === "consolidated"
                  ? "No consolidated invoices found"
                  : "No invoices found for this package"}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default InvoicesModal
