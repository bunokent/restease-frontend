import { useEffect, useMemo, useState } from "react"
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Wallet,
} from "lucide-react"
import { clientService } from "@/services/client.service"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

import { ClientPageHeader } from "@/components/client/ClientPageHeader"
import { StatCard } from "@/components/client/StatCard"
import { StatusPill, type PillTone } from "@/components/client/StatusPill"
import EmptyState from "@/components/EmptyState"
import { cn } from "@/lib/utils"
import { formatMoney, toNumber } from "@/lib/money"
import { toast } from "sonner"

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

function parseMonthYear(
  value?: string | null
): { year: number; month: number } | null {
  if (!value) return null

  const native = new Date(value)
  if (!isNaN(native.getTime())) {
    return { year: native.getFullYear(), month: native.getMonth() }
  }

  const match = value.match(/([A-Za-z]+)\s+\d{1,2},?\s*(\d{4})/)
  if (match) {
    const index = MONTH_NAMES.findIndex(
      (month) => month.toLowerCase() === match[1].toLowerCase()
    )
    if (index >= 0) {
      return { year: parseInt(match[2], 10), month: index }
    }
  }

  return null
}

const isOpenInvoice = (invoice: any) => {
  const status = invoice.status?.toLowerCase()
  return status !== "paid" && status !== "cancelled"
}

const isCancelledInvoice = (invoice: any) =>
  invoice.status?.toLowerCase() === "cancelled"

const formatCurrency = (value: unknown) => formatMoney(value, 2)

function invoiceTone(invoice: any): { tone: PillTone; label: string } {
  const status = invoice.status?.toLowerCase()

  if (invoice.is_overdue && isOpenInvoice(invoice)) {
    return { tone: "danger", label: "Overdue" }
  }

  switch (status) {
    case "paid":
      return { tone: "success", label: "Paid" }
    case "pending":
      return { tone: "warning", label: "Pending" }
    case "cancelled":
      return { tone: "muted", label: "Cancelled" }
    default:
      return { tone: "muted", label: invoice.status || "Unknown" }
  }
}

function statementTone(statement: any): { tone: PillTone; label: string } {
  if (statement.hasOverdue) return { tone: "danger", label: "Overdue" }
  if (statement.hasOpen) return { tone: "warning", label: "Unpaid" }
  if (statement.allCancelled) return { tone: "muted", label: "Cancelled" }
  return { tone: "success", label: "Paid" }
}

function buildStatements(invoices: any[]): any[] {
  const map = new Map<string, any>()

  invoices.forEach((item) => {
    const parsed =
      parseMonthYear(item.invoice.due_date) ??
      parseMonthYear(item.invoice.created_at)

    const key = parsed
      ? `${parsed.year}-${String(parsed.month + 1).padStart(2, "0")}`
      : "unknown"
    const label = parsed
      ? `${MONTH_NAMES[parsed.month]} ${parsed.year}`
      : "Undated"
    const sortValue = parsed ? parsed.year * 12 + parsed.month : -1

    let statement = map.get(key)
    if (!statement) {
      statement = {
        key,
        label,
        sortValue,
        invoices: [],
        amountDue: 0,
        amountPaid: 0,
        invoiceCount: 0,
        packageCount: 0,
        hasOpen: false,
        hasOverdue: false,
        allCancelled: true,
      }
      map.set(key, statement)
    }

    statement.invoices.push(item)
  })

  const statements = Array.from(map.values())

  statements.forEach((statement: any) => {
    statement.invoices.sort((a: any, b: any) => {
      const byPackage = a.packageName.localeCompare(b.packageName)
      if (byPackage !== 0) return byPackage
      return (
        (a.invoice.installment_number ?? 0) -
        (b.invoice.installment_number ?? 0)
      )
    })

    statement.invoiceCount = statement.invoices.length
    statement.packageCount = new Set(
      statement.invoices.map((item: any) => item.packageId)
    ).size
    statement.amountDue = statement.invoices.reduce(
      (sum: number, item: any) =>
        isOpenInvoice(item.invoice)
          ? sum + toNumber(item.invoice.remaining_balance)
          : sum,
      0
    )
    statement.amountPaid = statement.invoices.reduce(
      (sum: number, item: any) => sum + toNumber(item.invoice.amount_paid),
      0
    )
    statement.hasOpen = statement.invoices.some((item: any) =>
      isOpenInvoice(item.invoice)
    )
    statement.hasOverdue = statement.invoices.some(
      (item: any) => item.invoice.is_overdue && isOpenInvoice(item.invoice)
    )
    statement.allCancelled = statement.invoices.every((item: any) =>
      isCancelledInvoice(item.invoice)
    )
  })

  // Oldest month first; the farthest due date falls to the bottom.
  statements.sort((a: any, b: any) => a.sortValue - b.sortValue)

  return statements
}

type StatementFilter = "all" | "unpaid" | "paid"

/**
 * Client invoices page. Mirrors the mobile client invoice screen concept:
 * statements grouped by month, filter by all/unpaid/paid, and a drill-down
 * dialog for statement details.
 */
export default function ClientInvoices() {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [invoices, setInvoices] = useState<any[]>([])
  const [filter, setFilter] = useState<StatementFilter>("all")
  const [selectedStatement, setSelectedStatement] = useState<any>(null)

  const loadInvoices = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true)
      else setRefreshing(true)

      const data = await clientService.getClientData()

      // Flatten every package detail's invoices into one list.
      const allInvoices: any[] = []
      data.packages?.forEach((pkg: any) => {
        pkg.details?.forEach((detail: any) => {
          // The parent receipts are loaded alongside the monthly invoices, so
          // each child invoice can be grouped under its consolidated invoice.
          const consolidatedById = new Map<number, any>(
            (detail.consolidated_payment_invoices ?? []).map((ci: any) => [
              ci.id,
              ci,
            ])
          )

          detail.payment_invoices?.forEach((invoice: any) => {
            if (invoice && typeof invoice === "object") {
              allInvoices.push({
                invoice,
                packageName: pkg.service_package?.name || "Unknown Package",
                packageId: pkg.id,
                consolidatedInvoice: invoice.consolidated_payment_invoice_id
                  ? consolidatedById.get(invoice.consolidated_payment_invoice_id)
                  : undefined,
              })
            }
          })
        })
      })

      setInvoices(allInvoices)
    } catch (error: any) {
      toast.error(
        error?.message || "Failed to load invoices. Please try again."
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadInvoices()
  }, [])

  const statements = useMemo(() => buildStatements(invoices), [invoices])

  const paidCount = statements.filter((s: any) => !s.hasOpen).length
  const unpaidCount = statements.filter((s: any) => s.hasOpen).length
  const totalDue = statements.reduce(
    (sum: number, s: any) => sum + s.amountDue,
    0
  )

  const filteredStatements = statements.filter((statement: any) => {
    if (filter === "paid") return !statement.hasOpen
    if (filter === "unpaid") return statement.hasOpen
    return true
  })

  const filterOptions: {
    value: StatementFilter
    label: string
    count: number
  }[] = [
    { value: "all", label: "All", count: statements.length },
    { value: "unpaid", label: "Unpaid", count: unpaidCount },
    { value: "paid", label: "Paid", count: paidCount },
  ]

  const emptyMessage =
    filter === "paid"
      ? "No paid statements yet"
      : filter === "unpaid"
        ? "No unpaid statements"
        : "No invoices yet"

  const renderInvoiceCard = (item: any, key: string | number) => (
    <div
      key={key}
      className="rounded-xl border border-border bg-muted/40 p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">
            {item.packageName}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {item.invoice.inv_number || `Invoice #${item.invoice.id}`}
          </p>
          <p className="text-xs text-muted-foreground">
            {item.invoice.installment_number
              ? `Installment ${item.invoice.installment_number} • `
              : ""}
            {paymentMethodLabel(item.invoice.payment_method)}
          </p>
        </div>
        <StatusPill
          tone={invoiceTone(item.invoice).tone}
          label={invoiceTone(item.invoice).label}
          className="shrink-0"
        />
      </div>

      <div className="mt-3 flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
            Amount due
          </p>
          <p className="text-base font-bold text-foreground tabular-nums">
            ₱{formatCurrency(item.invoice.amount_due)}
          </p>
        </div>
        {toNumber(item.invoice.amount_paid) > 0 && (
          <div className="text-right">
            <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
              Paid
            </p>
            <p className="text-base font-bold text-emerald-600 tabular-nums dark:text-emerald-500">
              ₱{formatCurrency(item.invoice.amount_paid)}
            </p>
          </div>
        )}
      </div>

      {(item.invoice.due_date || item.invoice.reference_number) && (
        <div className="mt-2 space-y-0.5">
          {item.invoice.due_date && (
            <p className="text-xs text-muted-foreground">
              Due: {item.invoice.due_date}
            </p>
          )}
          {item.invoice.reference_number && (
            <p className="text-xs text-muted-foreground">
              Ref: {item.invoice.reference_number}
            </p>
          )}
        </div>
      )}
    </div>
  )

  return (
    <div className="space-y-6">
      <ClientPageHeader
        title="Invoices"
        subtitle="Track your payment history"
        onRefresh={() => loadInvoices(false)}
        refreshing={refreshing}
      />

      {/* Summary */}
      {loading ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-64 w-full rounded-2xl" />
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Total due"
              value={`₱${formatCurrency(totalDue)}`}
              icon={<Wallet />}
              tone="warning"
            />
            <StatCard
              label="Invoices"
              value={String(invoices.length)}
              icon={<FileText />}
              tone="muted"
            />
            <StatCard
              label="Unpaid"
              value={String(unpaidCount)}
              icon={<Clock />}
              tone="warning"
              caption="statements"
            />
            <StatCard
              label="Paid"
              value={String(paidCount)}
              icon={<CheckCircle2 />}
              tone="success"
              caption="statements"
            />
          </div>

          {/* Statements */}
          <section>
            <div className="mb-3 flex items-center justify-between gap-3 px-0.5">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Statements
              </h2>
              <p className="text-xs text-muted-foreground">Grouped by month</p>
            </div>

            <div
              role="tablist"
              aria-label="Filter statements"
              className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
            >
              {filterOptions.map((option) => {
                const selected = filter === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setFilter(option.value)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors",
                      selected
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span>{option.label}</span>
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

            {filteredStatements.length > 0 ? (
              <ul className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                {filteredStatements.map((statement: any) => {
                  const { tone, label } = statementTone(statement)
                  return (
                    <li
                      key={statement.key}
                      className="border-b border-border/60 last:border-0"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedStatement(statement)}
                        className="flex w-full items-start justify-between gap-3 p-4 text-left transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-card-foreground sm:text-base">
                            {statement.label}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {statement.invoiceCount} invoice
                            {statement.invoiceCount === 1 ? "" : "s"}
                            {statement.packageCount > 1
                              ? ` • ${statement.packageCount} packages`
                              : ""}
                          </p>

                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                            {statement.hasOpen ? (
                              <span className="flex items-baseline gap-1">
                                <span className="text-sm font-bold text-card-foreground tabular-nums">
                                  ₱{formatCurrency(statement.amountDue)}
                                </span>
                                <span className="text-xs font-normal text-muted-foreground">
                                  due
                                </span>
                              </span>
                            ) : (
                              <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-500">
                                Fully paid
                              </span>
                            )}
                            {statement.amountPaid > 0 && (
                              <span className="text-xs text-muted-foreground tabular-nums">
                                ₱{formatCurrency(statement.amountPaid)} paid
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-2">
                          <StatusPill tone={tone} label={label} />
                          <span className="flex items-center gap-0.5 text-xs text-muted-foreground">
                            View
                            <ChevronRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <EmptyState
                icon={FileText}
                title={emptyMessage}
                description={
                  filter === "all"
                    ? "Your statements will appear here once available."
                    : "Try a different filter."
                }
              />
            )}
          </section>
        </>
      )}

      {/* Statement drill-down dialog */}
      <Dialog
        open={selectedStatement !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedStatement(null)
        }}
      >
        <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto p-0 sm:max-w-lg">
          <DialogHeader className="border-b border-border/60 p-5 pr-12 text-left">
            <DialogTitle className="text-xl font-bold tracking-tight">
              {selectedStatement?.label ?? "Statement"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {selectedStatement?.invoiceCount ?? 0} invoice
              {selectedStatement?.invoiceCount === 1 ? "" : "s"} •{" "}
              {selectedStatement?.packageCount ?? 0} package
              {selectedStatement?.packageCount === 1 ? "" : "s"}
            </DialogDescription>
          </DialogHeader>

          {selectedStatement && (
            <>
              <div className="grid grid-cols-3 gap-2 border-b border-border/60 bg-muted/50 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">
                    Amount due
                  </p>
                  <p className="truncate text-sm font-bold text-card-foreground tabular-nums sm:text-base">
                    ₱{formatCurrency(selectedStatement.amountDue)}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">Paid</p>
                  <p className="truncate text-sm font-bold text-emerald-600 tabular-nums sm:text-base dark:text-emerald-500">
                    ₱{formatCurrency(selectedStatement.amountPaid)}
                  </p>
                </div>
                <div className="min-w-0 text-right">
                  <p className="text-[11px] text-muted-foreground">Status</p>
                  <p className="truncate text-sm font-bold text-card-foreground sm:text-base">
                    {statementTone(selectedStatement).label}
                  </p>
                </div>
              </div>

              <div className="space-y-3 p-4 sm:p-5">
                {(() => {
                  const groups = new Map<
                    string,
                    { parent: any | null; items: any[] }
                  >()

                  selectedStatement.invoices.forEach(
                    (item: any, itemIdx: number) => {
                      const parent = item.consolidatedInvoice
                      const key = parent
                        ? `consolidated-${parent.id}`
                        : `single-${item.invoice.id ?? itemIdx}`

                    if (!groups.has(key)) {
                      groups.set(key, { parent: parent ?? null, items: [] })
                    }
                    groups.get(key)!.items.push(item)
                  })

                  return Array.from(groups.entries()).map(
                    ([key, group], groupIdx) => {
                      if (!group.parent) {
                        return group.items.map((item, idx) =>
                          renderInvoiceCard(item, `${key}-${groupIdx}-${idx}`)
                        )
                      }

                      const parent = group.parent
                      const months = parent.installment_numbers?.length
                        ? parent.installment_numbers
                        : undefined

                      return (
                        <div
                          key={key}
                          className="space-y-2 rounded-2xl border border-primary/40 bg-primary/5 p-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3 px-1">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="truncate text-sm font-bold text-foreground">
                                  {parent.inv_number}
                                </p>
                                <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                                  Consolidated
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {months
                                  ? `Installments ${months.join(", ")}`
                                  : `${parent.installment_count} installment(s)`}
                                {parent.paid_at ? ` • ${parent.paid_at}` : ""}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
                                Paid
                              </p>
                              <p className="text-sm font-bold text-emerald-600 tabular-nums dark:text-emerald-500">
                                ₱{formatCurrency(parent.amount_paid)}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-2">
                            {group.items.map((item, idx) =>
                              renderInvoiceCard(
                                item,
                                `${key}-${groupIdx}-${idx}`
                              )
                            )}
                          </div>
                        </div>
                      )
                    }
                  )
                })()}
              </div>
            </>
          )}

          <div className="border-t border-border/60 p-4 sm:p-5">
            <Button
              variant="outline"
              onClick={() => setSelectedStatement(null)}
              className="h-11 w-full rounded-xl"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function paymentMethodLabel(method?: string | null): string {
  switch (method) {
    case "gcash":
      return "GCash"
    case "credit_card":
      return "Credit Card"
    case "cash":
      return "Cash"
    case "bank_transfer":
      return "Bank Transfer"
    default:
      return "N/A"
  }
}
