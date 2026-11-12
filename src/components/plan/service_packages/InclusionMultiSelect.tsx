// components/plan/InclusionMultiSelect.tsx
import { useMemo, useState } from "react"
import { Check, Search, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import type { Inclusion } from "@/types/service-package.type"

interface InclusionMultiSelectProps {
  inclusions: Inclusion[]
  selectedIds: number[]
  onChange: (ids: number[]) => void
  loading?: boolean
  label?: string
  placeholder?: string
  error?: string
}

const InclusionMultiSelect = ({
  inclusions,
  selectedIds,
  onChange,
  loading = false,
  label = "Inclusions",
  placeholder = "Search inclusions...",
  error,
}: InclusionMultiSelectProps) => {
  const [search, setSearch] = useState("")

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return inclusions
    return inclusions.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.description?.toLowerCase().includes(q)
    )
  }, [inclusions, search])

  const toggle = (id: number) => {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id]
    )
  }

  const selectedInclusions = inclusions.filter((i) =>
    selectedIds.includes(i.id)
  )

  return (
    <div className="space-y-2">
      {label && <Label>{label}</Label>}

      {/* Selected chips */}
      {selectedInclusions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedInclusions.map((inc) => (
            <Badge
              key={inc.id}
              variant="secondary"
              className="h-6 gap-1 pr-1 pl-2 text-[11px]"
            >
              {inc.name}
              <button
                type="button"
                onClick={() => toggle(inc.id)}
                className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                aria-label={`Remove ${inc.name}`}
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 pr-9 pl-9 text-sm"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted"
            aria-label="Clear search"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {/* List */}
      <div className="max-h-56 overflow-hidden rounded-md border">
        <ScrollArea className="h-56">
          {loading ? (
            <div className="p-3 text-center text-sm text-muted-foreground">
              Loading inclusions...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-3 text-center text-sm text-muted-foreground">
              {search
                ? "No inclusions match your search."
                : "No inclusions available."}
            </div>
          ) : (
            <div className="divide-y">
              {filtered.map((inc) => {
                const isSelected = selectedIds.includes(inc.id)
                return (
                  <button
                    key={inc.id}
                    type="button"
                    onClick={() => toggle(inc.id)}
                    className={cn(
                      "flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors",
                      isSelected ? "bg-primary/5" : "hover:bg-muted/50"
                    )}
                  >
                    <div
                      className={cn(
                        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input"
                      )}
                    >
                      {isSelected && <Check className="h-3 w-3" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{inc.name}</p>
                      {inc.description && (
                        <p className="line-clamp-1 text-xs text-muted-foreground">
                          {inc.description}
                        </p>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </ScrollArea>
      </div>

      {selectedIds.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {selectedIds.length} selected
        </p>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

export default InclusionMultiSelect
