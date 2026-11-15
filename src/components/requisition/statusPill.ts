/**
 * Shared status-pill styling for the employee request cards (items, jobs and
 * cash). Keeps the pill design and status colours identical everywhere so a
 * "pending" pill looks the same on every card type.
 */

const PILL_BASE = "px-1.5 py-0 text-[10px] capitalize";

const STATUS_COLORS: Record<string, string> = {
    pending:
        "bg-yellow-500/10 text-yellow-600 dark:text-yellow-500 border-yellow-500/20",
    approved:
        "bg-blue-500/10 text-blue-600 dark:text-blue-500 border-blue-500/20",
    in_progress:
        "bg-blue-500/10 text-blue-600 dark:text-blue-500 border-blue-500/20",
    declined:
        "bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20",
    disapproved:
        "bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20",
    rejected: "bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20",
    cancelled:
        "bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20",
    returned:
        "bg-orange-500/10 text-orange-600 dark:text-orange-500 border-orange-500/20",
    pending_verification:
        "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20",
    awaiting_disbursement:
        "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20",
    awaiting_payment:
        "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20",
    awaiting_release:
        "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20",
    completed:
        "bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20",
    disbursed:
        "bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20",
    paid: "bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20",
    released:
        "bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20",
};

const FALLBACK =
    "bg-muted text-muted-foreground border-border";

export function statusPillClass(status: string): string {
    return `${PILL_BASE} ${STATUS_COLORS[status] ?? FALLBACK}`;
}
