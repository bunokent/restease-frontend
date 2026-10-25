import { CalendarDays, ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
    CashAdvanceRequest,
    CashDisbursementRequest,
    CashReimbursementRequest,
} from "@/types/requisition.type";
import { cashStatusStyle, money, shortDate } from "./constants";

type Props =
    | {
          kind: "disbursement";
          request: CashDisbursementRequest;
          onView: () => void;
      }
    | {
          kind: "reimbursement";
          request: CashReimbursementRequest;
          onView: () => void;
      }
    | {
          kind: "advance";
          request: CashAdvanceRequest;
          onView: () => void;
      };

/**
 * Mobile-first tap-target card for an employee's own cash request.
 * The whole card is a button so it behaves well on touch devices.
 */
export default function CashRequestCard({ kind, request, onView }: Props) {
    const status = cashStatusStyle(request.status, kind);

    const number =
        kind === "disbursement"
            ? request.request_number
            : kind === "advance"
              ? request.advance_number
              : request.reimbursement_number;
    const title =
        kind === "disbursement"
            ? request.purpose
            : kind === "advance"
              ? "Cash Advance"
              : request.expense_description;
    const category =
        kind === "advance" ? null : request.expense_category;
    const amount =
        kind === "disbursement"
            ? request.requested_amount
            : kind === "advance"
              ? request.advance_amount
              : request.reimbursement_amount;
    const dateValue =
        kind === "disbursement"
            ? request.required_disbursement_date
            : kind === "advance"
              ? request.required_date
              : request.expense_date;
    const dateLabel =
        kind === "disbursement"
            ? "Needed by"
            : kind === "advance"
              ? "Required by"
              : "Expense date";

    return (
        <button
            type="button"
            onClick={onView}
            aria-label={`View ${kind} request ${number}`}
            className={cn(
                "group flex w-full flex-col gap-3 rounded-2xl",
                "border border-border/70 bg-card p-4 text-left",
                "shadow-[0_1px_2px_rgba(0,0,0,0.04)]",
                "transition-all duration-200 ease-out",
                "active:scale-[0.99] active:bg-muted/40 active:shadow-none",
                "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none",
            )}
        >
            {/* Row 1 — reference + status */}
            <div className="flex items-center justify-between gap-3">
                <span className="truncate font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground/80">
                    {number}
                </span>
                <Badge
                    variant="outline"
                    className={cn(
                        "h-5 shrink-0 rounded-full border-0 px-2 text-[10px] font-semibold uppercase tracking-wide",
                        status.className,
                    )}
                >
                    {status.label}
                </Badge>
            </div>

            {/* Row 2 — title (primary content) */}
            <p className="line-clamp-2 text-[15px] font-medium leading-snug tracking-[-0.01em] text-foreground">
                {title}
            </p>

            {/* Row 3 — amount (prominent on mobile) */}
            <div className="flex items-baseline justify-between gap-3">
                <span className="shrink-0 text-xl font-semibold leading-none tracking-tight tabular-nums text-foreground">
                    {money(amount)}
                </span>
                {category && (
                    <span className="min-w-0 truncate rounded-md bg-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {category}
                    </span>
                )}
            </div>

            {/* Divider */}
            <div className="h-px w-full bg-border/60" aria-hidden="true" />

            {/* Row 4 — date meta + chevron affordance */}
            <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 opacity-70" />
                    <span className="opacity-70">{dateLabel}</span>
                    <span className="truncate font-medium text-foreground/80">
                        {shortDate(dateValue)}
                    </span>
                </span>
                <ChevronRight
                    className={cn(
                        "h-4 w-4 shrink-0 text-muted-foreground/60",
                        "transition-all duration-200 ease-out",
                        "group-active:translate-x-0.5 group-active:text-foreground",
                    )}
                    aria-hidden="true"
                />
            </div>
        </button>
    );
}