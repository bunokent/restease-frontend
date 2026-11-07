import { useState } from "react"
import { toast } from "sonner"
import {
  ArrowUpRight,
  CalendarDays,
  CreditCard,
  Download,
  Loader2,
  RotateCcw,
  Tag,
  User,
  Wallet,
} from "lucide-react"
import { Link } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"

import { downloadCashReturnForm } from "@/services/requisition.service"
import type { CashReturn } from "@/types/requisition.type"
import { useAuth } from "@/contexts/AuthContext"

import { employeeName, money, shortDate } from "../constants"
import { cn } from "@/lib/utils"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  cashReturn: CashReturn | null
}

function Row({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: React.ReactNode
  icon?: React.ComponentType<{ className?: string }>
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <span className="flex shrink-0 items-center gap-2 text-xs font-medium text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {label}
      </span>
      <span className="min-w-0 truncate text-right text-sm font-medium text-foreground">
        {value}
      </span>
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
      {children}
    </h3>
  )
}

/**
 * Read-only view of a cash return, with a link back to the parent
 * disbursement. The link lands on the purchase-order details for the property
 * custodian and on the disbursement workspace for an administrator.
 */
const CashReturnViewDialog = ({ open, onOpenChange, cashReturn }: Props) => {
  const [downloading, setDownloading] = useState(false)
  const { user } = useAuth()

  if (!cashReturn) return null

  const disbursement = cashReturn.cash_disbursement ?? null
  const purchaseOrder = disbursement?.purchase_order ?? null
  const isReceived = (cashReturn.status ?? "returned").toLowerCase() === "received"

  const isAdmin = user?.active_role === "admin"
  const parentHref = !disbursement
    ? null
    : isAdmin
      ? `/admin/cash-requests/disbursement/${disbursement.id}`
      : purchaseOrder
        ? `/pc/purchase-orders/${purchaseOrder.id}`
        : null

  async function download() {
    if (!cashReturn) return
    setDownloading(true)
    try {
      await downloadCashReturnForm(cashReturn.id, cashReturn.return_number)
    } catch {
      toast.error("Failed to download the cash return form.")
    } finally {
      setDownloading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        {/* ── Hero banner ─────────────────────────────────────── */}
        <div className="relative shrink-0 overflow-hidden border-b bg-gradient-to-br from-muted/60 via-background to-background px-6 pt-6 pb-5">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 -right-16 h-44 w-44 rounded-full bg-amber-500 opacity-20 blur-3xl"
          />
          <div className="relative flex items-start justify-between gap-4 pr-8">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <RotateCcw className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-base leading-tight font-semibold">
                  Cash Return
                </DialogTitle>
                <DialogDescription className="mt-0.5 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                  {cashReturn.return_number}
                </DialogDescription>
              </div>
            </div>

            <Badge
              variant="outline"
              className={cn(
                "shrink-0 gap-1.5 rounded-full text-xs font-semibold capitalize",
                isReceived
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400"
              )}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {isReceived ? "Received" : "Returned"}
            </Badge>
          </div>

          {/* Amount hero */}
          <div className="relative mt-4 rounded-xl border bg-background/70 p-4">
            <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              Amount returned
            </p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums">
              {money(cashReturn.amount)}
            </p>
            <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-muted-foreground">
              {disbursement?.purpose ?? "Returned unused cash"}
            </p>
          </div>
        </div>

        {/* ── Body ────────────────────────────────────────────── */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5">
          <section>
            <SectionLabel>Details</SectionLabel>
            <div className="divide-y divide-border/60 rounded-xl border bg-card px-4">
              <Row
                label="Returned by"
                value={employeeName(cashReturn.returned_by)}
                icon={User}
              />
              <Row
                label="Received by"
                value={
                  cashReturn.received_by
                    ? `${employeeName(cashReturn.received_by)} · Admin`
                    : "Pending"
                }
                icon={User}
              />
              <Row
                label="Returned on"
                value={shortDate(cashReturn.returned_at)}
                icon={CalendarDays}
              />
              <Row
                label="Received on"
                value={
                  cashReturn.received_at
                    ? shortDate(cashReturn.received_at)
                    : "—"
                }
                icon={CalendarDays}
              />
            </div>
          </section>

          {/* Parent disbursement */}
          {disbursement && (
            <section>
              <SectionLabel>Disbursement</SectionLabel>
              <div className="rounded-xl border bg-card px-4">
                <Row
                  label="Disbursement no."
                  value={
                    <span className="font-mono">
                      {disbursement.request_number}
                    </span>
                  }
                  icon={Wallet}
                />
                <Row
                  label="Category"
                  value={disbursement.expense_category}
                  icon={Tag}
                />
                {purchaseOrder && (
                  <Row
                    label="Purchase order"
                    value={
                      <span className="font-mono">
                        {purchaseOrder.po_number}
                      </span>
                    }
                    icon={CreditCard}
                  />
                )}
                <Row
                  label="Payment method"
                  value={
                    disbursement.actual_payment_method ??
                    disbursement.payment_method
                  }
                  icon={CreditCard}
                />
              </div>

              {parentHref && (
                <Link
                  to={parentHref}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "mt-3 w-full cursor-pointer border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary"
                  )}
                >
                  <ArrowUpRight className="mr-2 h-4 w-4" />
                  {isAdmin ? "View Cash Disbursement" : "View Purchase Order"}
                </Link>
              )}
            </section>
          )}

          {cashReturn.remarks && (
            <section>
              <SectionLabel>Remarks</SectionLabel>
              <p className="rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground">
                {cashReturn.remarks}
              </p>
            </section>
          )}
        </div>

        {/* ── Footer ──────────────────────────────────────────── */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t bg-muted/30 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <Button
            variant="outline"
            className="cursor-pointer"
            disabled={downloading}
            onClick={download}
          >
            {downloading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Download Form
          </Button>
          <Button
            variant="ghost"
            className="w-full cursor-pointer sm:w-auto"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default CashReturnViewDialog
