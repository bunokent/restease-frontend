import {
  BadgeCheck,
  Banknote,
  Building2,
  CalendarClock,
  ExternalLink,
  FileText,
  Hash,
  Receipt,
  StickyNote,
  UserRound,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import type { PaymentPurchase } from "@/types/purchasing.type"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  payment: PaymentPurchase | null
  batchCode?: string | null
}

const money = (value?: string | number | null) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(value ?? 0) || 0)

const fmtDate = (value?: string | null) => {
  if (!value) return "—"
  const date = new Date(value.replace(" ", "T"))
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function PaymentRecordViewDialog({
  open,
  onOpenChange,
  payment,
  batchCode,
}: Props) {
  const employee = payment?.recorded_by
  const recordedByName = employee
    ? [employee.f_name, employee.l_name].filter(Boolean).join(" ")
    : "—"
  const bankCheck = [payment?.bank_name, payment?.check_number]
    .filter(Boolean)
    .join(" · ")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        {/* ── Hero ── */}
        <div className="relative shrink-0 overflow-hidden border-b bg-gradient-to-br from-emerald-500/10 via-background to-background px-6 pt-6 pb-5">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 -right-16 h-44 w-44 rounded-full bg-emerald-500 opacity-20 blur-3xl"
          />
          <div className="relative flex items-start justify-between gap-4 pr-8">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600/10 text-emerald-600 dark:text-emerald-400">
                <Receipt className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-base leading-tight font-semibold">
                  Payment Record
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-xs">
                  {batchCode ? (
                    <span className="font-mono">{batchCode}</span>
                  ) : (
                    "Purchase payment"
                  )}
                </DialogDescription>
              </div>
            </div>

            <Badge
              variant="outline"
              className="shrink-0 gap-1.5 rounded-full border-emerald-500/40 bg-emerald-500/10 text-xs font-medium text-emerald-700 dark:text-emerald-400"
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              Recorded
            </Badge>
          </div>

          <div className="relative mt-4 rounded-xl border bg-background/70 p-4">
            <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              Amount paid
            </p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-emerald-700 tabular-nums dark:text-emerald-400">
              {money(payment?.amount_paid)}
            </p>
          </div>
        </div>

        {/* ── Body ── */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 py-5">
          <section className="divide-y rounded-xl border bg-card">
            <Row icon={Banknote} label="Payment method">
              <span className="capitalize">
                {payment?.payment_method || "—"}
              </span>
            </Row>
            <Row icon={Hash} label="Reference no.">
              <span className="font-mono">{payment?.reference_number || "—"}</span>
            </Row>
            <Row icon={Receipt} label="Receipt no.">
              {payment?.receipt_url ? (
                <a
                  href={payment.receipt_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono font-medium text-primary hover:underline"
                >
                  {payment.receipt_number || "View receipt"}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span className="font-mono">
                  {payment?.receipt_number || "—"}
                </span>
              )}
            </Row>
            {bankCheck && (
              <Row icon={Building2} label="Bank / Check">
                {bankCheck}
              </Row>
            )}
            {payment?.check_date && (
              <Row icon={CalendarClock} label="Check date">
                {fmtDate(payment.check_date)}
              </Row>
            )}
            <Row icon={CalendarClock} label="Paid on">
              {fmtDate(payment?.paid_at)}
            </Row>
            <Row icon={UserRound} label="Recorded by">
              {recordedByName}
            </Row>
          </section>

          {payment?.receipt_url && (
            <a
              href={payment.receipt_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 transition-colors hover:bg-emerald-500/10"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <FileText className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {payment.receipt_file_name || "Receipt"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Open the uploaded receipt
                  </p>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-emerald-600 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-emerald-400" />
            </a>
          )}

          {payment?.notes && (
            <div className="flex items-start gap-2.5 rounded-xl border bg-muted/30 p-3">
              <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Notes
                </p>
                <p className="mt-0.5 text-sm whitespace-pre-wrap text-foreground/90">
                  {payment.notes}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="flex shrink-0 items-center justify-end border-t bg-muted/30 px-6 py-4 pb-6">
          <Button
            variant="outline"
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

function Row({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <span className="flex shrink-0 items-center gap-2 text-xs font-medium text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </span>
      <span className="min-w-0 text-right text-sm font-medium break-words">
        {children}
      </span>
    </div>
  )
}

export default PaymentRecordViewDialog
