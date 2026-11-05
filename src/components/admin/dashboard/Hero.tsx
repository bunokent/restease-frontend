import { Button } from "@/components/ui/button"
import { type ComponentType } from "react"
import { ShieldCheck } from "lucide-react"

export interface HeroAction {
  label: string
  icon: ComponentType<{ className?: string }>
  onClick: () => void
  variant?: "default" | "outline"
}

export const Hero = ({ actions }: { actions: HeroAction[] }) => (
  <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-blue-500/10 via-background to-background p-6 sm:p-8">
    <div
      aria-hidden
      className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-blue-500 opacity-20 blur-3xl"
    />
    <div
      aria-hidden
      className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-indigo-500 opacity-10 blur-3xl"
    />
    <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
          Administration
        </p>
        <h1 className="mt-1 flex items-center gap-3 text-3xl font-bold tracking-tight">
          <ShieldCheck className="h-8 w-8 text-blue-600 dark:text-blue-400" />
          Admin Overview
        </h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          One view of cases, cash, inventory, and payroll across the business.
        </p>
      </div>
      {actions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {actions.map((a) => {
            const Icon = a.icon
            return (
              <Button
                key={a.label}
                variant={a.variant ?? "default"}
                className={a.variant === "outline" ? "bg-background/60 backdrop-blur" : "shadow-sm"}
                onClick={a.onClick}
              >
                <Icon className="mr-2 h-4 w-4" />
                {a.label}
              </Button>
            )
          })}
        </div>
      )}
    </div>
  </div>
)