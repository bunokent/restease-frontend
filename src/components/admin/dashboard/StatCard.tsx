import { type ComponentType } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface StatCardProps {
  label: string
  value: string
  icon: ComponentType<{ className?: string }>
  iconColorClass?: string
  valueClassName?: string
  onClick?: () => void
  loading?: boolean
  error?: boolean
}

export const StatCard = ({
  label,
  value,
  icon: Icon,
  iconColorClass,
  valueClassName,
  onClick,
  loading,
  error,
}: StatCardProps) => (
  <Card
    className={cn(
      "group relative overflow-hidden transition-all",
      onClick && "cursor-pointer hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md",
    )}
    onClick={onClick}
  >
    <div
      className={cn(
        "absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-500 group-hover:opacity-10",
        iconColorClass?.split(" ")[0],
      )}
    />
    <CardContent className="relative z-10 flex items-center gap-4 p-5">
      <div
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm transition-transform group-hover:scale-110",
          iconColorClass,
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className={cn("text-2xl leading-none font-bold tracking-tight", valueClassName)}>
          {loading ? <span className="animate-pulse text-muted-foreground">…</span> : error ? "—" : value}
        </p>
        <p className="mt-1 truncate text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
          {label}
        </p>
      </div>
    </CardContent>
  </Card>
)