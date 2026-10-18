import type {
    JobFulfillment,
    JobFulfillmentMode,
    JobFulfillmentStatus,
    ServiceProviderType,
} from "@/types/requisition.type";

/** Modes of payment offered when recording a job fulfillment. */
export const JOB_FULFILLMENT_MODES: {
    value: JobFulfillmentMode;
    label: string;
}[] = [
    { value: "cash", label: "Cash" },
    { value: "credit", label: "Credit" },
];

export function jobFulfillmentModeLabel(value?: string | null): string {
    return (
        JOB_FULFILLMENT_MODES.find((mode) => mode.value === value)?.label ?? "—"
    );
}

export const SERVICE_PROVIDER_TYPES: {
    value: ServiceProviderType;
    label: string;
}[] = [
    { value: "internal", label: "Internal Employee" },
    { value: "external", label: "External" },
];

/** Statuses an employee can still act on (upload proof). */
export const EMPLOYEE_ACTIONABLE_STATUSES = new Set([
    "in_progress",
    "pending_verification",
]);

/** Fulfillment statuses that block a duplicate active record. */
export const ACTIVE_FULFILLMENT_STATUSES: JobFulfillmentStatus[] = [
    "in_progress",
    "pending_verification",
];

interface StatusStyle {
    label: string;
    className: string;
    /** Solid swatch used for the accent rail on mobile cards. */
    accent: string;
}

const FULFILLMENT_STATUS_STYLES: Record<string, StatusStyle> = {
    in_progress: {
        label: "In Progress",
        className:
            "bg-blue-500/10 text-blue-600 dark:text-blue-500 border-blue-500/20",
        accent: "bg-blue-500",
    },
    pending_verification: {
        label: "Awaiting Verification",
        className:
            "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20",
        accent: "bg-amber-500",
    },
    completed: {
        label: "Completed",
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

export function fulfillmentStatusStyle(status: string): StatusStyle {
    return (
        FULFILLMENT_STATUS_STYLES[status] ?? {
            label: status,
            className: "",
            accent: "bg-muted-foreground",
        }
    );
}

/**
 * Human-readable provider label — an internal employee name, or the external
 * company/individual name.
 */
export function providerLabel(
    fulfillment?: Pick<
        JobFulfillment,
        "provider_type" | "provider_employee" | "service_provider"
    > | null
): string {
    if (!fulfillment) return "—";

    if (fulfillment.provider_type === "internal") {
        return fulfillment.provider_employee
            ? employeeName(fulfillment.provider_employee)
            : "—";
    }

    return fulfillment.service_provider || "—";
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
    disapproved: {
        label: "Disapproved",
        className:
            "bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20",
        accent: "bg-red-500",
    },
    in_progress: {
        label: "In Progress",
        className:
            "bg-blue-500/10 text-blue-600 dark:text-blue-500 border-blue-500/20",
        accent: "bg-blue-500",
    },
    pending_verification: {
        label: "Awaiting Verification",
        className:
            "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20",
        accent: "bg-amber-500",
    },
    completed: {
        label: "Completed",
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

export function jobStatusStyle(status: string): StatusStyle {
    return (
        STATUS_STYLES[status] ?? {
            label: status,
            className: "",
            accent: "bg-muted-foreground",
        }
    );
}

/** Turn a raw role slug ("property_custodian") into a display label. */
export function roleLabel(value?: string | null): string {
    if (!value) return "—";

    return value
        .split("_")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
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

export function employeeName(
    employee?: { f_name?: string; l_name?: string } | null
): string {
    if (!employee?.f_name && !employee?.l_name) return "—";

    return `${employee.f_name ?? ""} ${employee.l_name ?? ""}`.trim();
}
