import { useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Search, User, Plus, Package } from "lucide-react"
import type { Casket, CasketRequest } from "@/types/manufacturing.type"
import type { WorkerInfo } from "./workers/WorkerHistoryDialog"

interface ManufacturingSearchProps {
  caskets: Casket[]
  jobOrders: CasketRequest[]
  workers: WorkerInfo[]
  onRequest: (casketId: number, type: string) => void
  onWorkerSelect: (worker: WorkerInfo) => void
  onSearch?: (term: string) => void
}

const ManufacturingSearch = ({
  caskets,
  jobOrders,
  workers,
  onRequest,
  onWorkerSelect,
  onSearch,
}: ManufacturingSearchProps) => {
  const [search, setSearch] = useState("")

  const term = search.trim().toLowerCase()
  const isSearching = term.length > 0

  // ──────────────────────────────────────────────
  // Casket types with counts
  // ──────────────────────────────────────────────
  const casketTypes = useMemo(() => {
    const map: Record<
      string,
      {
        type: string
        casketId: number
        completed: number
        pending: number
      }
    > = {}

    caskets.forEach((c) => {
      if (!map[c.type]) {
        map[c.type] = {
          type: c.type,
          casketId: c.id,
          completed: 0,
          pending: 0,
        }
      }
    })

    jobOrders.forEach((job) => {
      const type = job.casket?.type ?? "Unknown"
      if (!map[type]) return
      if (job.manufactured_casket?.status === "done") {
        map[type].completed += 1
      } else if (job.manufactured_casket?.status === "pending") {
        map[type].pending += 1
      }
    })

    return Object.values(map)
  }, [caskets, jobOrders])

  const filteredCasketTypes = useMemo(() => {
    if (!isSearching) return casketTypes
    return casketTypes.filter(({ type }) =>
      type.toLowerCase().includes(term)
    )
  }, [casketTypes, term, isSearching])

  // ──────────────────────────────────────────────
  // Workers
  // ──────────────────────────────────────────────
  const filteredWorkers = useMemo(() => {
    if (!isSearching) return []
    return workers
      .filter((w) =>
        `${w.f_name} ${w.l_name}`.toLowerCase().includes(term)
      )
      .slice(0, 8)
  }, [workers, term, isSearching])

  function handleSearch(value: string) {
    setSearch(value)
    onSearch?.(value)
  }

  return (
    <div className="space-y-6">
      {/* ── SEARCH BAR ── */}
      <div className="relative w-full max-w-xl">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search casket type or worker name..."
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* ── WORKER RESULTS ── */}
      {isSearching && filteredWorkers.length > 0 && (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-muted-foreground">
            Workers ({filteredWorkers.length})
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {filteredWorkers.map((worker) => (
              <Card
                key={worker.id}
                className="cursor-pointer transition-all hover:border-primary hover:shadow-md"
                onClick={() => onWorkerSelect(worker)}
              >
                <CardContent className="flex items-center gap-3 p-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-500">
                    <User className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {worker.f_name} {worker.l_name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      View history
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ── CASKET CATALOG CARDS ── */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-muted-foreground">
            {isSearching ? "Casket Types" : "Casket Catalog"}
          </h3>
          <span className="text-xs text-muted-foreground">
            {filteredCasketTypes.length} type
            {filteredCasketTypes.length !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filteredCasketTypes.length === 0 ? (
            <div className="col-span-full rounded-md border py-12 text-center text-sm text-muted-foreground">
              {isSearching
                ? `No casket types match "${search}"`
                : "No caskets available."}
            </div>
          ) : (
            filteredCasketTypes.map(
              ({ type, casketId, completed, pending }) => (
                <Card
                  key={type}
                  className="group relative overflow-hidden border bg-card transition-all duration-200 hover:border-primary hover:shadow-lg"
                >
                  {/* Decorative top accent */}
                  <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 opacity-0 transition-opacity group-hover:opacity-100" />

                  <CardContent className="flex flex-col gap-3 p-4">
                    {/* Top: Icon + Status Badge */}
                    <div className="flex items-start justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Package className="h-5 w-5" />
                      </div>

                      {pending > 0 ? (
                        <Badge
                          variant="secondary"
                          className="bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500/20 dark:text-yellow-400"
                        >
                          {pending} pending
                        </Badge>
                      ) : completed > 0 ? (
                        <Badge
                          variant="secondary"
                          className="bg-green-500/10 text-green-600 hover:bg-green-500/20 dark:text-green-400"
                        >
                          Available
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-muted-foreground"
                        >
                          No stock
                        </Badge>
                      )}
                    </div>

                    {/* Type Name */}
                    <div className="space-y-1">
                      <h4 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-tight capitalize text-foreground">
                        {type}
                      </h4>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-2 rounded-md bg-muted/40 p-2 text-center">
                      <div>
                        <p className="text-lg font-bold leading-none text-foreground">
                          {completed}
                        </p>
                        <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                          Done
                        </p>
                      </div>
                      <div className="border-l border-border/50">
                        <p className="text-lg font-bold leading-none text-foreground">
                          {pending}
                        </p>
                        <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                          Pending
                        </p>
                      </div>
                    </div>

                    {/* Request Button */}
                    <Button
                      size="sm"
                      className="mt-1 w-full cursor-pointer bg-primary/10 text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                      variant="ghost"
                      onClick={() => onRequest(casketId, type)}
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" />
                      Request Production
                    </Button>
                  </CardContent>
                </Card>
              )
            )
          )}
        </div>
      </div>

      {/* ── EMPTY STATE ── */}
      {isSearching &&
        filteredCasketTypes.length === 0 &&
        filteredWorkers.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">
            No caskets or workers found for "{search}"
          </p>
        )}
    </div>
  )
}

export default ManufacturingSearch