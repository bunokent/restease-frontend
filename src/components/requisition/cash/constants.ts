import type {
    CashRequestKind,
    PaymentMethod,
} from "@/types/requisition.type";

/** Categories offered in both cash request forms. */
export const EXPENSE_CATEGORIES = [
    "Office Supplies",
    "Transportation",
    "Meals & Representation",
    "Utilities",
    "Maintenance & Repairs",
    "Medical Supplies",
    "Funeral Supplies",
    "Professional Fees",
    "Communication",
    "Miscellaneous",
    "Others",
] as const;

export function isPredefinedExpenseCategory(value: string): boolean {
    return (EXPENSE_CATEGORIES as readonly string[]).includes(value);
}

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
    { value: "cash", label: "Cash" },
    { value: "cheque", label: "Cheque" },
    { value: "bank_transfer", label: "Bank Transfer" },
    { value: "online", label: "Online Payment" },
];

export function paymentMethodLabel(value?: string | null): string {
    return PAYMENT_METHODS.find((method) => method.value === value)?.label ?? "—";
}

interface StatusStyle {
    label: string;
    className: string;
    /** Solid swatch used for the accent rail on mobile cards. */
    accent: string;
}

const STATUS_STYLES: Record<string, StatusStyle> = {
    pending: {
        label: "Pending",
        className:
            "bg-yellow-500/10 text-yellow-600 dark:text-yellow-500 border-yellow-500/20",
        accent: "bg-yellow-500",
    },
    approved: {
        label: "Approved",
        className:
            "bg-blue-500/10 text-blue-600 dark:text-blue-500 border-blue-500/20",
        accent: "bg-blue-500",
    },
    rejected: {
        label: "Rejected",
        className:
            "bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20",
        accent: "bg-red-500",
    },
    returned: {
        label: "Returned for Correction",
        className:
            "bg-orange-500/10 text-orange-600 dark:text-orange-500 border-orange-500/20",
        accent: "bg-orange-500",
    },
    awaiting_disbursement: {
        label: "Awaiting Disbursement",
        className:
            "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20",
        accent: "bg-amber-500",
    },
    awaiting_payment: {
        label: "Awaiting Payment",
        className:
            "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20",
        accent: "bg-amber-500",
    },
    awaiting_release: {
        label: "Awaiting Release",
        className:
            "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20",
        accent: "bg-amber-500",
    },
    form_generated: {
        label: "Form Generated",
        className:
            "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
        accent: "bg-indigo-500",
    },
    awaiting_signed_form: {
        label: "Awaiting Signed Form",
        className:
            "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
        accent: "bg-violet-500",
    },
    completed: {
        label: "Completed",
        className:
            "bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20",
        accent: "bg-green-500",
    },
    disbursed: {
        label: "Disbursed",
        className:
            "bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20",
        accent: "bg-green-500",
    },
    paid: {
        label: "Paid",
        className:
            "bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20",
        accent: "bg-green-500",
    },
    released: {
        label: "Released",
        className:
            "bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20",
        accent: "bg-green-500",
    },
    cancelled: {
        label: "Cancelled",
        className:
            "bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/20",
        accent: "bg-gray-400",
    },
};

export function cashStatusStyle(
    status: string,
    kind?: CashRequestKind
): StatusStyle {
    if (status === "completed") {
        const label = kind
            ? releaseStatusLabel(kind)
            : STATUS_STYLES.completed.label;

        return { ...STATUS_STYLES.completed, label };
    }

    return (
        STATUS_STYLES[status] ?? {
            label: status,
            className: "",
            accent: "bg-muted-foreground",
        }
    );
}

/** The status a request reaches once its funds are actually released. */
export function releaseStatusForKind(
    kind: CashRequestKind
): "disbursed" | "paid" | "released" {
    if (kind === "disbursement") return "disbursed";
    if (kind === "advance") return "released";
    return "paid";
}

/** Human label for the terminal "released" status of a kind. */
export function releaseStatusLabel(kind: CashRequestKind): string {
    if (kind === "disbursement") return "Disbursed";
    if (kind === "advance") return "Released";
    return "Paid";
}

/** Human label for the processing page header of a kind. */
export function kindLabel(kind: CashRequestKind): string {
    if (kind === "disbursement") return "Cash Disbursement";
    if (kind === "advance") return "Cash Advance";
    return "Cash Reimbursement";
}

/** The status a kind reaches while waiting for its funds to be released. */
export function awaitingStatusForKind(kind: CashRequestKind): string {
    if (kind === "disbursement") return "awaiting_disbursement";
    if (kind === "advance") return "awaiting_release";
    return "awaiting_payment";
}

/** Route segment for the processing page of a kind. */
export function kindPath(kind: CashRequestKind): string {
    return kind === "advance" ? "advance" : kind;
}

export function money(value?: number | string | null): string {
    const amount = Number(value ?? 0);

    return new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
    }).format(Number.isFinite(amount) ? amount : 0);
}

export function shortDate(value?: string | null): string {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

export function dateTime(value?: string | null): string {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

/** Compact timestamp for narrow (mobile) layouts. */
export function dateTimeCompact(value?: string | null): string {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-PH", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export function employeeName(
    employee?: { f_name?: string; l_name?: string } | null
): string {
    if (!employee?.f_name && !employee?.l_name) return "—";

    return `${employee.f_name ?? ""} ${employee.l_name ?? ""}`.trim();
}
