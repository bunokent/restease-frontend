import { useState } from "react";
import {
    Truck,
    User,
    Phone,
    CalendarClock,
    PackageCheck,
    CircleAlert,
    ChevronDown,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { Transport, TransportStatus } from "@/types/transport.type";

/* ─────────────────────────────────────────────
   Status styles — mirrors the PC transports view
   ───────────────────────────────────────────── */

const STATUS_STYLES: Record<
    TransportStatus,
    { label: string; className: string }
> = {
    pending: {
        label: "Pending",
        className: "bg-muted text-muted-foreground border-border",
    },
    assigned: {
        label: "Assigned",
        className:
            "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20",
    },
    picked_up: {
        label: "Picked Up",
        className:
            "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
    },
    in_transit: {
        label: "In Transit",
        className:
            "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20",
    },
    delivered: {
        label: "Delivered",
        className:
            "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
    },
    completed: {
        label: "Completed",
        className:
            "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
    },
    failed: {
        label: "Failed",
        className: "bg-destructive/10 text-destructive border-destructive/20",
    },
    cancelled: {
        label: "Cancelled",
        className: "bg-muted text-muted-foreground border-border",
    },
};

/** A dispatch is "in flight" while in one of these states. */
const ACTIVE_STATUSES: TransportStatus[] = [
    "pending",
    "assigned",
    "picked_up",
    "in_transit",
];

/**
 * Picks the dispatch to surface first: the most recent active one,
 * falling back to the most recent dispatch overall.
 */
function pickPrimaryDispatch(transports?: Transport[]): Transport | null {
    if (!transports || transports.length === 0) return null;

    const active = transports.filter((t) => ACTIVE_STATUSES.includes(t.status));
    const pool = active.length > 0 ? active : transports;

    return [...pool].sort(
        (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];
}

function formatDateTime(value?: string | null) {
    if (!value) return null;
    return new Date(value).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

/** "5 box" / "5" when no unit is recorded. */
function formatQty(value: number | null | undefined, unit?: string | null) {
    const amount = value ?? 0;
    return unit ? `${amount} ${unit}` : `${amount}`;
}

function StatusBadge({ status }: { status: TransportStatus }) {
    const style = STATUS_STYLES[status];
    return (
        <Badge
            variant="outline"
            className={cn(
                "shrink-0 px-1.5 py-0 text-[10px] font-medium whitespace-nowrap",
                style.className
            )}
        >
            {style.label}
        </Badge>
    );
}

function RiderLine({
    transport,
    className,
}: {
    transport: Transport;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "flex min-w-0 items-center gap-1.5 text-muted-foreground",
                className
            )}
        >
            <User className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
                {transport.rider?.name ?? "No rider assigned yet"}
            </span>
            {transport.rider?.contact_number && (
                <span className="flex shrink-0 items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {transport.rider.contact_number}
                </span>
            )}
        </div>
    );
}

/* ─────────────────────────────────────────────
   Shared body — rider, timeline, failure, items
   ───────────────────────────────────────────── */

function DispatchBody({ transport }: { transport: Transport }) {
    const scheduled = formatDateTime(transport.scheduled_at);
    const delivered = formatDateTime(
        transport.delivered_at ?? transport.completed_at
    );
    const items = transport.items ?? [];

    return (
        <div className="space-y-2.5">
            {/* Rider */}
            <RiderLine transport={transport} className="text-xs" />

            {/* Timeline */}
            {(scheduled || delivered) && (
                <div className="space-y-1 text-xs text-muted-foreground">
                    {scheduled && (
                        <div className="flex items-center gap-1.5">
                            <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                            <span>Scheduled for {scheduled}</span>
                        </div>
                    )}
                    {delivered && (
                        <div className="flex items-center gap-1.5">
                            <PackageCheck className="h-3.5 w-3.5 shrink-0" />
                            <span>Delivered {delivered}</span>
                        </div>
                    )}
                </div>
            )}

            {/* Failure reason */}
            {transport.status === "failed" && transport.failure_reason && (
                <div className="flex items-start gap-1.5 rounded-lg bg-destructive/10 px-2.5 py-1.5 text-xs text-destructive">
                    <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{transport.failure_reason}</span>
                </div>
            )}

            {/* Dispatched items — dispatched vs. received quantity */}
            {items.length > 0 && (
                <>
                    <Separator />
                    <ul className="space-y-2">
                        {items.map((item) => (
                            <li key={item.id} className="text-xs">
                                <p className="truncate font-medium">
                                    {item.item_name}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 pl-3 text-[11px] tabular-nums text-muted-foreground">
                                    <span>
                                        Dispatched{" "}
                                        {formatQty(
                                            item.quantity,
                                            item.item_unit
                                        )}
                                    </span>
                                    <span>
                                        Received{" "}
                                        {formatQty(
                                            item.quantity_received,
                                            item.item_unit
                                        )}
                                    </span>
                                </div>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );
}

/* ─────────────────────────────────────────────
   Compact row — used under each request card
   ───────────────────────────────────────────── */

function CompactDispatch({
    transport,
    className,
}: {
    transport: Transport;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "flex items-center gap-2 rounded-lg border bg-muted/30 px-2.5 py-1.5 text-xs",
                className
            )}
        >
            <Truck className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="shrink-0 font-medium">Delivery</span>
            <StatusBadge status={transport.status} />
            <RiderLine
                transport={transport}
                className="ml-auto overflow-hidden text-[11px]"
            />
        </div>
    );
}

/* ─────────────────────────────────────────────
   Full block — the current dispatch in the sheet
   ───────────────────────────────────────────── */

function FullDispatch({ transport }: { transport: Transport }) {
    return (
        <div className="space-y-2.5 rounded-xl border p-3">
            {/* Header */}
            <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="shrink-0 text-sm font-semibold">Delivery</span>
                <span className="truncate text-xs text-muted-foreground">
                    {transport.transport_number}
                </span>
                <span className="ml-auto">
                    <StatusBadge status={transport.status} />
                </span>
            </div>

            <DispatchBody transport={transport} />
        </div>
    );
}

/* ─────────────────────────────────────────────
   Expandable block — an earlier dispatch
   ───────────────────────────────────────────── */

function ExpandableDispatch({ transport }: { transport: Transport }) {
    const [open, setOpen] = useState(false);
    const itemCount = transport.items?.length ?? 0;

    return (
        <div className="overflow-hidden rounded-xl border">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                className="flex w-full items-center gap-2 px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted/40"
            >
                <Truck className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="shrink-0 font-medium">
                    {transport.transport_number}
                </span>
                <StatusBadge status={transport.status} />

                <span className="ml-auto flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                    <User className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                        {transport.rider?.name ?? "No rider assigned"}
                    </span>
                </span>

                <span className="flex shrink-0 items-center gap-1 text-[11px] tabular-nums text-muted-foreground">
                    {itemCount > 0 && (
                        <span>
                            {itemCount} item{itemCount === 1 ? "" : "s"}
                        </span>
                    )}
                    <ChevronDown
                        className={cn(
                            "h-4 w-4 transition-transform duration-200",
                            open && "rotate-180"
                        )}
                    />
                </span>
            </button>

            {open && (
                <div className="border-t px-2.5 py-2.5">
                    <DispatchBody transport={transport} />
                </div>
            )}
        </div>
    );
}

/* ─────────────────────────────────────────────
   Public component
   ───────────────────────────────────────────── */

interface DispatchStatusProps {
    transports?: Transport[];
    variant?: "compact" | "full";
    className?: string;
}

export default function DispatchStatus({
    transports,
    variant = "compact",
    className,
}: DispatchStatusProps) {
    const primary = pickPrimaryDispatch(transports);
    if (!primary) return null;

    if (variant === "compact") {
        return <CompactDispatch transport={primary} className={className} />;
    }

    // Newest first, so the most recent dispatch sits on top.
    const others = (transports ?? [])
        .filter((t) => t.id !== primary.id)
        .sort(
            (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
        );

    return (
        <div className={cn("space-y-2", className)}>
            <FullDispatch transport={primary} />

            {others.length > 0 && (
                <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                        Earlier dispatches ({others.length})
                    </p>
                    {others.map((transport) => (
                        <ExpandableDispatch
                            key={transport.id}
                            transport={transport}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
