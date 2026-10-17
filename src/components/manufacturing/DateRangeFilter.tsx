import { useSearchParams } from "react-router-dom"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"

export function DateRangeFilter() {
  const [searchParams, setSearchParams] = useSearchParams()
  const from = searchParams.get("from") ?? ""
  const to = searchParams.get("to") ?? ""

  function update(key: "from" | "to", value: string) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next)
  }

  function clear() {
    setSearchParams({})
  }

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-muted/20 p-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="date-from" className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          From
        </label>
        <Input
          id="date-from"
          type="date"
          value={from}
          onChange={(e) => update("from", e.target.value)}
          className="w-[160px]"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="date-to" className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          To
        </label>
        <Input
          id="date-to"
          type="date"
          value={to}
          onChange={(e) => update("to", e.target.value)}
          className="w-[160px]"
        />
      </div>
      {(from || to) && (
        <Button variant="outline" size="sm" onClick={clear} className="cursor-pointer">
          <X className="mr-1 h-3 w-3" />
          Clear
        </Button>
      )}
      <p className="text-xs text-muted-foreground ml-auto">
        Default: current week (since Saturday)
      </p>
    </div>
  )
}