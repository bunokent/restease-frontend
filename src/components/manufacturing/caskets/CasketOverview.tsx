import { useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Search,
  Package,
  CheckCircle2,
  Boxes,
  Layers,
  Plus,
} from "lucide-react"
import type { Casket, CasketRequest } from "@/types/manufacturing.type"

interface CasketOverviewProps {
  caskets: Casket[]
  jobOrders: CasketRequest[]
  onSearch?: (term: string) => void
  onRequest?: (casketId: number, type: string) => void
}

const CasketOverview = ({
  caskets,
  jobOrders,
  onSearch,
  onRequest,
}: CasketOverviewProps) => {
  const [search, setSearch] = useState("")

  // ─────────────────────────────────────
  // Type data (from catalog + completed count)
  // ─────────────────────────────────────
  const typeData = useMemo(() => {
    const map: Record<
      string,
      { type: string; casketId: number; completed: number; pending: number }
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

  const filteredTypes = useMemo(() => {
    if (!search.trim()) return typeData
    const term = search.toLowerCase()
    return typeData.filter((t) => t.type.toLowerCase().includes(term))
  }, [typeData, search])

  // ─────────────────────────────────────
  // Overall stats
  // ─────────────────────────────────────
  const stats = useMemo(() => {
    const totalTypes = caskets.length
    const totalJobs = jobOrders.length
    const completed = jobOrders.filter(
      (j) => j.manufactured_casket?.status === "done"
    ).length
    const pending = jobOrders.filter(
      (j) => j.manufactured_casket?.status === "pending"
    ).length

    return { totalTypes, totalJobs, completed, pending }
  }, [caskets, jobOrders])

  function handleSearch(value: string) {
    setSearch(value)
    onSearch?.(value)
  }

  return (
    <div className="space-y-6">
      {/* ── Stats Row ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10 text-blue-500">
              <Boxes className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.totalTypes}</p>
              <p className="text-xs text-muted-foreground">Casket Types</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-purple-500/10 text-purple-500">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.totalJobs}</p>
              <p className="text-xs text-muted-foreground">Total Job Orders</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-yellow-500">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-yellow-500/10 text-yellow-500">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.pending}</p>
              <p className="text-xs text-muted-foreground">Pending Jobs</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10 text-green-500">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.completed}</p>
              <p className="text-xs text-muted-foreground">Completed Caskets</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Search + Casket Type Cards ── */}
      <div>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Casket Catalog</h2>
            <p className="text-xs text-muted-foreground">
              Browse types and request production
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search casket type..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filteredTypes.length === 0 ? (
            <div className="col-span-full rounded-md border py-12 text-center text-sm text-muted-foreground">
              {search
                ? `No casket types match "${search}"`
                : "No casket types available."}
            </div>
          ) : (
            filteredTypes.map(({ type, casketId, completed, pending }) => (
              <Card
                key={type}
                className="group transition-all hover:border-primary hover:shadow-md"
              >
                <CardContent className="flex flex-col items-center justify-center gap-2 p-4">
                  {/* Count */}
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold">{completed}</span>
                    <span className="text-xs text-muted-foreground">
                      done
                    </span>
                  </div>

                  {/* Type name */}
                  <span className="truncate text-center text-xs font-medium capitalize text-foreground">
                    {type}
                  </span>

                  {/* Pending badge */}
                  {pending > 0 && (
                    <Badge variant="secondary" className="text-[10px]">
                      {pending} pending
                    </Badge>
                  )}

                  {/* Request button */}
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-1 w-full cursor-pointer group-hover:bg-primary group-hover:text-primary-foreground"
                    onClick={() => onRequest?.(casketId, type)}
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    Request
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default CasketOverview