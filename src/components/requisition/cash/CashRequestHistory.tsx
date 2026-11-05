import { useState } from "react";
import {
    BadgeCheck,
    Banknote,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    FilePlus2,
    FileSignature,
    PencilLine,
    RotateCcw,
    Undo2,
    XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { dateTime, dateTimeCompact, employeeName } from "./constants";
import type {
    CashRequestChange,
    CashRequestHistoryAction,
    CashRequestUpdate,
} from "@/types/requisition.type";

interface ActionMeta {
    label: string;
    description: string;
    icon: LucideIcon;
    /** Rail + icon colours of the entry. */
    className: string;
}

const ACTION_META: Record<CashRequestHistoryAction, ActionMeta> = {
    created: {
        label: "Request submitted",
        description: "Created and submitted for review.",
        icon: FilePlus2,
        className: "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    updated: {
        label: "Request updated",
        description: "The request details were edited.",
        icon: PencilLine,
        className:
            "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    returned: {
        label: "Returned for correction",
        description: "Sent back to the requester for correction.",
        icon: Undo2,
        className:
            "border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-400",
    },
    resubmitted: {
        label: "Request resubmitted",
        description: "Corrections applied and resubmitted for review.",
        icon: RotateCcw,
        className:
            "border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    },
    cancelled: {
        label: "Request cancelled",
        description: "The request was cancelled.",
        icon: XCircle,
        className:
            "border-gray-500/30 bg-gray-500/10 text-gray-600 dark:text-gray-400",
    },
    approved: {
        label: "Approved",
        description: "Reviewed and approved — awaiting fund release.",
        icon: CheckCircle2,
        className:
            "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    rejected: {
        label: "Rejected",
        description: "The request was rejected.",
        icon: XCircle,
        className:
            "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
    },
    released: {
        label: "Funds released",
        description:
            "The release details were recorded and the signed form generated.",
        icon: Banknote,
        className:
            "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    // Legacy step of the removed signed-form hand-off, kept so old trails
    // still render meaningfully.
    awaiting_signature: {
        label: "Awaiting signed form",
        description: "The form was handed over for the requester's signature.",
        icon: FileSignature,
        className:
            "border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-400",
    },
    completed: {
        label: "Completed",
        description: "The transaction was closed.",
        icon: BadgeCheck,
        className:
            "border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-500",
    },
};

type Variant = "admin" | "employee";

interface Props {
    updates?: CashRequestUpdate[];
    className?: string;
    /** Employee id of the signed-in user — their own name is never repeated. */
    currentEmployeeId?: string | null;
    /**
     * "admin" shows the full trail with names, "employee" a compact trail
     * that fits a phone screen.
     */
    variant?: Variant;
}

/**
 * Audit trail of a cash request — every submission, edit, return and
 * cancellation, shared by the admin and the requester.
 */
export default function CashRequestHistory({
    updates,
    className,
    currentEmployeeId,
    variant = "admin",
}: Props) {
    const trail = updates ?? [];
    const [open, setOpen] = useState(trail.length <= 3);
    const compact = variant === "employee";

    if (trail.length === 0) {
        return null;
    }

    // Newest first — the latest change is what both sides look for.
    const entries = [...trail].reverse();

    return (
        <div className={cn("mt-5", className)}>
            <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                aria-expanded={open}
                className="mb-2 flex w-full items-center justify-between gap-2 text-left"
            >
                <h3
                    className={cn(
                        "font-semibold uppercase tracking-wider text-muted-foreground",
                        compact ? "text-[10px]" : "text-[11px]",
                    )}
                >
                    History
                    <span className="ml-1.5 text-muted-foreground/70">
                        ({trail.length})
                    </span>
                </h3>
                {open ? (
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
            </button>

            {open && (
                <ol className={cn("space-y-2", compact && "space-y-1.5")}>
                    {entries.map((entry) => (
                        <HistoryEntry
                            key={entry.id}
                            entry={entry}
                            currentEmployeeId={currentEmployeeId}
                            compact={compact}
                        />
                    ))}
                </ol>
            )}
        </div>
    );
}

function HistoryEntry({
    entry,
    currentEmployeeId,
    compact,
}: {
    entry: CashRequestUpdate;
    currentEmployeeId?: string | null;
    compact: boolean;
}) {
    const meta = ACTION_META[entry.action] ?? ACTION_META.updated;
    const Icon = meta.icon;
    const isMe =
        !!currentEmployeeId && entry.edited_by?.id === currentEmployeeId;

    // The employee never sees the requester's name — only the admin does, and
    // even then it is skipped when the signed-in user is the requester.
    const actor = compact
        ? isMe
            ? null
            : "Admin"
        : isMe
          ? "You"
          : employeeName(entry.edited_by);

    return (
        <li
            className={cn(
                "rounded-xl border border-border/60 bg-card",
                compact ? "p-2.5" : "p-3",
            )}
        >
            <div className="flex items-start gap-2.5">
                <span
                    className={cn(
                        "flex shrink-0 items-center justify-center rounded-lg border",
                        compact ? "h-6 w-6" : "h-7 w-7",
                        meta.className,
                    )}
                >
                    <Icon className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
                </span>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                        <p
                            className={cn(
                                "font-semibold leading-tight",
                                compact ? "text-[13px]" : "text-sm",
                            )}
                        >
                            {meta.label}
                        </p>
                        <p
                            className={cn(
                                "text-muted-foreground",
                                compact ? "text-[10px]" : "text-[11px]",
                            )}
                        >
                            {compact
                                ? dateTimeCompact(entry.created_at)
                                : dateTime(entry.created_at)}
                        </p>
                    </div>

                    {actor && !compact && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            {actor} · {meta.description}
                        </p>
                    )}

                    {actor && compact && (
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {actor}
                        </p>
                    )}

                    {/*
                     * The employee only needs the diffs — the original
                     * values of a fresh request are already shown in the
                     * details above, so the creation entry stays bare.
                     */}
                    {entry.changes &&
                        entry.changes.length > 0 &&
                        !(compact && entry.action === "created") && (
                            <ul
                                className={cn(
                                    "space-y-1.5",
                                    compact && "mt-1 space-y-1",
                                )}
                            >
                                {entry.changes.map((change) => (
                                    <ChangeRow
                                        key={`${entry.id}-${change.field}`}
                                        change={change}
                                        compact={compact}
                                    />
                                ))}
                            </ul>
                        )}

                    {entry.note && (
                        <p
                            className={cn(
                                "rounded-lg border-l-2 border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300",
                                compact
                                    ? "mt-1.5 px-2 py-1 text-[11px]"
                                    : "mt-2 px-2.5 py-1.5 text-xs",
                            )}
                        >
                            {entry.note}
                        </p>
                    )}
                </div>
            </div>
        </li>
    );
}

function ChangeRow({
    change,
    compact,
}: {
    change: CashRequestChange;
    compact: boolean;
}) {
    if (compact) {
        /* One line per change — the employee reads this on a phone. */
        return (
            <li className="text-[11px] leading-snug text-muted-foreground">
                <span className="font-medium text-foreground/80">
                    {change.label}:
                </span>{" "}
                {change.from && (
                    <span className="line-through decoration-muted-foreground/50">
                        {change.from}
                    </span>
                )}
                {change.from && change.to && <span> → </span>}
                <span className="line-clamp-2 font-medium text-foreground">
                    {change.to ?? "—"}
                </span>
            </li>
        );
    }

    return (
        <li className="text-xs">
            <span className="text-muted-foreground">{change.label}</span>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                {change.from && (
                    <span className="text-muted-foreground line-through decoration-muted-foreground/50">
                        {change.from}
                    </span>
                )}
                {change.from && change.to && (
                    <span className="text-muted-foreground">→</span>
                )}
                <span className="font-medium">{change.to ?? "—"}</span>
            </div>
        </li>
    );
}
