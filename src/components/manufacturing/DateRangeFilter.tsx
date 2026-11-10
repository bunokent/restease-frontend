import { useSearchParams } from "react-router-dom"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Calendar as CalendarIcon, X, RotateCcw } from "lucide-react"

// Helper to format a Date object to "YYYY-MM-DD" for the inputs
const formatInputDate = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

// Helper to get the most recent Saturday (Start of your custom week)
const getStartOfWeek = (date = new Date()) => {
  const d = new Date(date)
  const day = d.getDay() // 0 (Sun) to 6 (Sat)
  // If today is Saturday (6), diff is 0. Otherwise, go back to the previous Saturday.
  const diff = (day - 6 + 7) % 7 
  d.setDate(d.getDate() - diff)
  return d
}

export function DateRangeFilter({ searchParams, setSearchParams }: { searchParams?: URLSearchParams; setSearchParams?: (params: URLSearchParams | Record<string, string>) => void } = {}) {
  const [internalSearchParams, internalSetSearchParams] = useSearchParams()
  const params = searchParams ?? internalSearchParams
  const setParams = setSearchParams ?? internalSetSearchParams
  const from = params.get("from") ?? ""
  const to = params.get("to") ?? ""

  function update(key: "from" | "to", value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  function clear() {
    const next = new URLSearchParams(params)
    next.delete("from")
    next.delete("to")
    setParams(next)
  }

  // ── Quick Presets ──
  function setPreset(preset: "thisWeek" | "lastWeek" | "thisMonth") {
    const today = new Date()
    let start = new Date()
    let end = new Date()

    if (preset === "thisWeek") {
      start = getStartOfWeek(today)
      end = today
    } else if (preset === "lastWeek") {
      const lastWeekEnd = getStartOfWeek(today)
      lastWeekEnd.setDate(lastWeekEnd.getDate() - 1)
      start = getStartOfWeek(lastWeekEnd)
      end = lastWeekEnd
    } else if (preset === "thisMonth") {
      start = new Date(today.getFullYear(), today.getMonth(), 1)
      end = today
    }

    const next = new URLSearchParams(params)
    next.set("from", formatInputDate(start))
    next.set("to", formatInputDate(end))
    setParams(next)
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border bg-muted/20 p-4 sm:flex-row sm:items-end sm:justify-between">
      
      {/* ── Date Inputs ── */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="date-from" className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            From
          </label>
          <div className="relative">
            <Input
              id="date-from"
              type="date"
              value={from}
              max={to || undefined} // Can't pick a start date after the end date
              onChange={(e) => update("from", e.target.value)}
              className="w-[160px] pl-9"
            />
            <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="date-to" className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            To
          </label>
          <div className="relative">
            <Input
              id="date-to"
              type="date"
              value={to}
              min={from || undefined} // Can't pick an end date before the start date
              onChange={(e) => update("to", e.target.value)}
              className="w-[160px] pl-9"
            />
            <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          </div>
        </div>

        {/* Clear Button */}
        {(from || to) && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={clear} 
            className="h-9 cursor-pointer text-muted-foreground hover:text-foreground"
          >
            <X className="mr-1.5 h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>

      {/* ── Quick Presets & Default Hint ── */}
      <div className="flex flex-col items-start gap-2 sm:items-end">
        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setPreset("thisWeek")}
            className="h-8 cursor-pointer text-xs font-medium"
          >
            This Week
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPreset("lastWeek")}
            className="h-8 cursor-pointer text-xs font-medium"
          >
            Last Week
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPreset("thisMonth")}
            className="h-8 cursor-pointer text-xs font-medium"
          >
            This Month
          </Button>
        </div>
        {!from && !to && (
          <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <RotateCcw className="h-3 w-3" />
            Default: Current week (since Saturday)
          </p>
        )}
      </div>
    </div>
  )
}
