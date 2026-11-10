import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type PillTone = "primary" | "success" | "warning" | "danger" | "muted"

interface StatusPillProps {
  tone: PillTone
  label?: string | null
  icon?: React.ReactNode
  className?: string
}

const toneColors: Record<PillTone, string> = {
  primary: "bg-primary text-primary-foreground",
  success:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-900",
  warning:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-400 dark:border-amber-900",
  danger: "bg-destructive/10 text-destructive border-destructive/20",
  muted: "bg-muted text-muted-foreground border-transparent",
}

/**
 * Tinted status pill. Mirrors the mobile StatusPill concept, adapted for web
 * using shadcn/ui Badge.
 */
export function StatusPill({ tone, label, icon, className }: StatusPillProps) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize",
        toneColors[tone],
        className
      )}
    >
      {icon}
      {label}
    </Badge>
  )
}
