import { AlertTriangle, type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface ProcessingStat {
    label: string;
    value: string;
    icon: LucideIcon;
    valueClassName?: string;
    dot?: string;
}

interface Props {
    /** Small pill on the left, e.g. "Cash Requests". */
    badge: string;
    /** Uppercase kicker above the title. */
    kicker: string;
    title: string;
    description: string;
    icon: LucideIcon;
    /** Count of items that still need an admin action. */
    pendingCount?: number;
    /** Text shown after the pending count, e.g. "awaiting action". */
    pendingLabel?: string;
    stats: ProcessingStat[];
}

/**
 * Hero header for admin request-processing pages. Mirrors the purchase orders
 * header: a gradient panel with a status pill, an actionable pending badge, a
 * title row, and a bordered stat strip.
 */
export default function RequestProcessingHeader({
    badge,
    kicker,
    title,
    description,
    icon: Icon,
    pendingCount = 0,
    pendingLabel = "awaiting action",
    stats,
}: Props) {
    const hasPending = pendingCount > 0;

    return (
        <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
            <div
                aria-hidden
                className={cn(
                    "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
                    hasPending ? "bg-primary" : "bg-muted-foreground"
                )}
            />

            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge
                            variant="outline"
                            className="gap-1.5 rounded-full text-xs font-medium"
                        >
                            <span
                                className={cn(
                                    "h-1.5 w-1.5 rounded-full",
                                    hasPending ? "bg-primary" : "bg-muted-foreground"
                                )}
                            />
                            {badge}
                        </Badge>

                        {hasPending && (
                            <Badge
                                variant="outline"
                                className="gap-1.5 rounded-full border-orange-500/40 bg-orange-50 text-xs font-medium text-orange-700 dark:bg-orange-950/30 dark:text-orange-400"
                            >
                                <AlertTriangle className="h-3 w-3" />
                                {pendingCount} {pendingLabel}
                            </Badge>
                        )}
                    </div>

                    <div>
                        <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                            {kicker}
                        </p>
                        <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                            <Icon className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                            {title}
                        </h1>
                    </div>

                    <p className="max-w-xl text-sm text-muted-foreground">
                        {description}
                    </p>
                </div>
            </div>

            <div
                className={cn(
                    "relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border",
                    stats.length >= 6 ? "sm:grid-cols-3" : "sm:grid-cols-4"
                )}
            >
                {stats.map((stat) => (
                    <Stat key={stat.label} {...stat} />
                ))}
            </div>
        </div>
    );
}

function Stat({ label, value, icon: Icon, valueClassName, dot }: ProcessingStat) {
    return (
        <div className="bg-background p-4">
            <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                <Icon className="h-3 w-3" />
                {label}
            </div>
            <div className="flex items-baseline gap-2">
                {dot && (
                    <span
                        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dot)}
                        aria-hidden
                    />
                )}
                <p
                    className={cn(
                        "truncate font-mono text-lg font-semibold tabular-nums",
                        valueClassName
                    )}
                >
                    {value}
                </p>
            </div>
        </div>
    );
}
