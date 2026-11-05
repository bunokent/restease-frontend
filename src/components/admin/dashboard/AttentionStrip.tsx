import { type ComponentType } from "react"
import { AlertTriangle, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"

export interface AttentionItem {
  key: string
  label: string
  count: number
  icon: ComponentType<{ className?: string }>
  severity: "info" | "warning" | "danger"
  onClick: () => void
}

const STYLES: Record<AttentionItem["severity"], string> = {
  info: "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:border-blue-500/60",
  warning:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:border-amber-500/60",
  danger:
    "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300 hover:border-red-500/60",
}

export const AttentionStrip = ({ items }: { items: AttentionItem[] }) => {
  const active = items.filter((i) => i.count > 0)

  if (active.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-4 w-4" />
        All clear — nothing needs attention right now.
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
        <AlertTriangle className="h-3.5 w-3.5" />
        Needs attention
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {active.map((i) => {
          const Icon = i.icon
          return (
            <button
              key={i.key}
              type="button"
              onClick={i.onClick}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-all hover:-translate-y-0.5 hover:shadow-sm",
                STYLES[i.severity],
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="tabular-nums">{i.count}</span>
              <span className="opacity-80">{i.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}