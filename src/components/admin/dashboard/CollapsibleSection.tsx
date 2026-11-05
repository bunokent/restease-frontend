import { useState, type ReactNode } from "react"
import { ChevronDown, Loader2 } from "lucide-react"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface Props {
  title: string
  summary?: string
  badge?: string | number
  children: ReactNode
  /** Called once when the section first expands. */
  onFirstOpen?: () => Promise<void> | void
  defaultOpen?: boolean
}

export const CollapsibleSection = ({
  title,
  summary,
  badge,
  children,
  onFirstOpen,
  defaultOpen = false,
}: Props) => {
  const [open, setOpen] = useState(defaultOpen)
  const [loaded, setLoaded] = useState(defaultOpen)
  const [loading, setLoading] = useState(false)

  const handleOpenChange = async (next: boolean) => {
    setOpen(next)
    if (next && !loaded) {
      try {
        setLoading(true)
        await onFirstOpen?.()
      } finally {
        setLoaded(true)
        setLoading(false)
      }
    }
  }

  return (
    <Collapsible open={open} onOpenChange={handleOpenChange}>
      <div className="rounded-xl border bg-card shadow-sm">
        <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-muted/50 rounded-t-xl">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold">{title}</h2>
              {badge !== undefined && badge !== "" && (
                <Badge variant="secondary" className="text-[10px]">
                  {badge}
                </Badge>
              )}
            </div>
            {summary && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {summary}
              </p>
            )}
          </div>
          {loading ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
          ) : (
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                open && "rotate-180",
              )}
            />
          )}
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="border-t p-5">
            {children}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  )
}