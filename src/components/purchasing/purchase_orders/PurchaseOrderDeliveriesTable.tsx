import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Truck,
} from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import type { Delivery, Invoice } from "@/types/purchasing.type"

const PAGE_SIZE = 8

interface Props {
  deliveries: Delivery[]
  invoices: Invoice[]
  roleSegment?: string | null
  onViewInvoice: (invoiceId: string) => void
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number.isFinite(value) ? value : 0)

const formatDate = (value?: string | null) => {
  if (!value) return "—"
  try {
    return format(new Date(value.replace(" ", "T")), "MMM d, yyyy")
  } catch {
    return value
  }
}

const deliveryLabel = (delivery: Delivery) => {
  const riderName = delivery.rider
    ? [delivery.rider.f_name, delivery.rider.l_name].filter(Boolean).join(" ")
    : null

  if (delivery.delivery_source === "in_house" && riderName) {
    return riderName
  }

  return delivery.delivery_number ?? "Delivery"
}

const statusStyles = (status: string) => {
  switch (status.toLowerCase()) {
    case "paid":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
    case "ongoing":
      return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
    default:
      return "border-muted-foreground/20 bg-muted text-muted-foreground"
  }
}

/**
 * Net 15 purchase orders raise one invoice per delivery, so the two are shown
 * together: each row is a delivery with its invoice status and quick actions
 * to open either record. Paginated client-side at 8 rows per page.
 */
export default function PurchaseOrderDeliveriesTable({
  deliveries,
  invoices,
  roleSegment,
  onViewInvoice,
}: Props) {
  const [page, setPage] = useState(1)

  const invoiceByDelivery = useMemo(() => {
    const map = new Map<string, Invoice>()
    invoices.forEach((invoice) => {
      if (invoice.delivery_id) map.set(invoice.delivery_id, invoice)
    })
    return map
  }, [invoices])

  const totalPages = Math.max(1, Math.ceil(deliveries.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const pageDeliveries = deliveries.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  )

  const from = deliveries.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1
  const to = Math.min(safePage * PAGE_SIZE, deliveries.length)

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="pl-6">Delivery</TableHead>
                <TableHead>Delivered At</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Invoice Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="pr-6 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageDeliveries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="rounded-full bg-muted p-3">
                        <Truck
                          className="h-5 w-5 text-muted-foreground"
                          strokeWidth={1.5}
                        />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          No deliveries yet
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Deliveries and their invoices appear here.
                        </p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                pageDeliveries.map((delivery) => {
                  const invoice = invoiceByDelivery.get(delivery.id) ?? null
                  const status = invoice?.payment_status ?? "not_invoiced"

                  return (
                    <TableRow
                      key={delivery.id}
                      className="transition-colors hover:bg-muted/40"
                    >
                      <TableCell className="pl-6">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                            <Truck className="h-4 w-4" />
                          </div>
                          <span className="font-mono text-sm font-semibold">
                            {deliveryLabel(delivery)}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(delivery.delivered_at)}
                      </TableCell>

                      <TableCell>
                        {invoice ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium">
                            <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                            {invoice.invoice_number}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        )}
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded-full text-xs font-medium capitalize",
                            statusStyles(status)
                          )}
                        >
                          {status.replace("_", " ")}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right font-mono text-sm tabular-nums">
                        {invoice ? formatCurrency(Number(invoice.total) || 0) : "—"}
                      </TableCell>

                      <TableCell className="pr-6">
                        <div className="flex flex-nowrap items-center justify-end gap-2 whitespace-nowrap">
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="shrink-0 cursor-pointer whitespace-nowrap"
                          >
                            <Link
                              to={`/${roleSegment}/deliveries/${delivery.id}`}
                              className="inline-flex items-center gap-1.5 whitespace-nowrap"
                            >
                              <Eye className="h-3.5 w-3.5 shrink-0" />
                              <span>View</span>
                            </Link>
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            disabled={!invoice}
                            onClick={() =>
                              invoice && onViewInvoice(invoice.id)
                            }
                            className="shrink-0 cursor-pointer gap-1.5 whitespace-nowrap"
                          >
                            <FileText className="h-3.5 w-3.5 shrink-0" />
                            <span>View Invoice</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      {deliveries.length > 0 && (
        <div className="flex flex-col gap-3 border-t px-6 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <span className="text-muted-foreground">
            Showing {from}–{to} of {deliveries.length}
          </span>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="cursor-pointer"
              disabled={safePage <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </Button>

            <span className="text-muted-foreground">
              Page {safePage} of {totalPages}
            </span>

            <Button
              size="sm"
              variant="outline"
              className="cursor-pointer"
              disabled={safePage >= totalPages}
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}
