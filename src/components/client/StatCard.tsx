import { cn } from "@/lib/utils"

type StatTone = "primary" | "success" | "warning" | "danger" | "muted"

interface StatCardProps {
  label: string
  value: string
  icon?: React.ReactNode
  tone?: StatTone
  caption?: string
  className?: string
}

const toneStyles: Record<StatTone, string> = {
  primary: "text-primary bg-primary/10 border-primary/15",
  success:
    "text-emerald-600 bg-emerald-50 border-emerald-200/60 dark:text-emerald-400 dark:bg-emerald-950/40 dark:border-emerald-900/50",
  warning:
    "text-amber-600 bg-amber-50 border-amber-200/60 dark:text-amber-400 dark:bg-amber-950/40 dark:border-amber-900/50",
  danger:
    "text-destructive bg-destructive/10 border-destructive/20 dark:bg-destructive/20",
  muted: "text-muted-foreground bg-muted border-border",
}

/**
 * Compact metric tile used on the client dashboard and invoice summaries.
 * Optimised for a 2-column mobile grid and a 4-column desktop grid.
 */
export function StatCard({
  label,
  value,
  icon,
  tone = "primary",
  caption,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col rounded-2xl border border-border bg-card p-3.5 shadow-sm sm:p-4",
        className
      )}
    >
      <div className="flex items-center gap-2">
        {icon && (
          <span
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border [&_svg]:h-4 [&_svg]:w-4",
              toneStyles[tone]
            )}
          >
            {icon}
          </span>
        )}
        <span className="truncate text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          {label}
        </span>
      </div>

      <p className="mt-2 truncate text-lg font-bold tracking-tight text-foreground tabular-nums sm:text-xl">
        {value}
      </p>
      {caption && (
        <p className="mt-0.5 text-xs text-muted-foreground">{caption}</p>
      )}
    </div>
  )
}
