// components/plan/CasketSelect.tsx
import { useEffect, useState } from "react"
import { Check, Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import type { Casket } from "@/types/service-package.type"

interface CasketSelectProps {
  caskets: Casket[]
  value: number | null
  onChange: (id: number | null) => void
  loading?: boolean
  error?: string
}

const formatPrice = (value: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 0,
  }).format(value)

const CasketSelect = ({
  caskets,
  value,
  onChange,
  loading = false,
  error,
}: CasketSelectProps) => {
  const [search, setSearch] = useState("")

  const filtered = caskets.filter((c) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      c.type.toLowerCase().includes(q) ||
      c.color.toLowerCase().includes(q) ||
      c.size.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-2">
      <Label>Casket</Label>

      <div className="relative">
        <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search caskets..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 pr-9 pl-9 text-sm"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      <div className="max-h-56 overflow-hidden rounded-md border">
        <ScrollArea className="h-56">
          {loading ? (
            <div className="p-3 text-center text-sm text-muted-foreground">
              Loading caskets...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-3 text-center text-sm text-muted-foreground">
              No caskets found.
            </div>
          ) : (
            <div className="divide-y">
              <button
                key="none"
                type="button"
                onClick={() => onChange(null)}
                className={cn(
                  "flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors",
                  value === null ? "bg-primary/5" : "hover:bg-muted/50"
                )}
              >
                <div
                  className={cn(
                    "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                    value === null
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input"
                  )}
                >
                  {value === null && <Check className="h-3 w-3" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">None</p>
                  <p className="truncate text-xs text-muted-foreground">
                    No casket (cremation-only package)
                  </p>
                </div>
              </button>
              {filtered.map((c) => {
                const isSelected = value === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onChange(c.id)}
                    className={cn(
                      "flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors",
                      isSelected ? "bg-primary/5" : "hover:bg-muted/50"
                    )}
                  >
                    <div
                      className={cn(
                        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input"
                      )}
                    >
                      {isSelected && <Check className="h-3 w-3" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{c.type}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {c.color} · {c.size} · {formatPrice(c.price)}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </ScrollArea>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

export default CasketSelect
