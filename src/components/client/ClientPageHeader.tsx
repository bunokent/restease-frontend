import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface ClientPageHeaderProps {
  title: string
  subtitle?: string
  onRefresh?: () => void
  refreshing?: boolean
  action?: React.ReactNode
  className?: string
}

/**
 * Compact, mobile-first page heading used by every client screen.
 * Keeps the title/subtitle aligned and the refresh affordance reachable on
 * small screens without crowding the app bar.
 */
export function ClientPageHeader({
  title,
  subtitle,
  onRefresh,
  refreshing = false,
  action,
  className,
}: ClientPageHeaderProps) {
  return (
    <div className={cn("flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {action}
        {onRefresh && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={refreshing}
            className="gap-1.5"
            aria-label="Refresh"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
            />
            <span className="hidden sm:inline">
              {refreshing ? "Refreshing…" : "Refresh"}
            </span>
          </Button>
        )}
      </div>
    </div>
  )
}
