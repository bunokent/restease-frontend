import { useMemo, useState, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Search, User, Eye, Boxes, RefreshCw, Plus, Factory, Ship } from "lucide-react"
import type { Casket, CasketRequest } from "@/types/manufacturing.type"
import type { WorkerInfo } from "../workers/WorkerHistoryDialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

interface CasketCatalogProps {
  caskets: Casket[]
  jobOrders: CasketRequest[]
  workers: WorkerInfo[]
  onRequest: (casketId: number, type: string) => void
  onAdjust: (casket: Casket) => void
  onWorkerSelect: (worker: WorkerInfo) => void
  onSearch?: (term: string) => void
}

// ✅ ULTRA-ROBUST CHECK (Handles "t", "true", true, 1)
const checkIsImported = (casket: Casket) => {
  const val = (casket as Casket & { is_purchasable?: boolean | number | string | null }).is_purchasable
  if (val === true || val === 1) return true
  if (typeof val === 'string') {
    const v = val.toLowerCase()
    return v === '1' || v === 'true' || v === 't'
  }
  return false
}

const getReorderPoint = (casket: Casket) => {
  const itemDetail = (casket as Casket & { item_detail?: { rop?: number | string | null } | null }).item_detail
  if (checkIsImported(casket) && itemDetail?.rop != null) return Number(itemDetail.rop)
  return Number((casket as Casket & { mfg_point?: number | string | null }).mfg_point ?? 0)
}

const getStockColor = (stock: number, rop: number) => {
  if (stock <= 0) return "text-red-500"
  if (stock <= rop) return "text-orange-500"
  return "text-green-600"
}

const getStockDotColor = (stock: number, rop: number) => {
  if (stock <= 0) return "bg-red-500"
  if (stock <= rop) return "bg-orange-500"
  return "bg-green-500"
}

const PAGE_SIZE = 7

function CasketTable({ title, icon, caskets, jobOrders, onRequest, onAdjust, showPending = true }: any) {
  const [page, setPage] = useState(1)

  // Reset page when the caskets array changes (e.g., searching or switching catalog)
  useEffect(() => {
    setPage(1)
  }, [caskets])

  const totalColumns = showPending ? 6 : 5
  const totalPages = Math.ceil(caskets.length / PAGE_SIZE)
  const startIndex = (page - 1) * PAGE_SIZE
  const paginatedCaskets = caskets.slice(startIndex, startIndex + PAGE_SIZE)

  return (
    <Card className="overflow-hidden border">
      <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/50 px-6 py-3">
        <CardTitle className="text-base font-semibold flex items-center gap-2">{icon}{title}</CardTitle>
        <Badge variant="secondary">{caskets.length} items</Badge>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="pl-6 py-3 text-xs font-medium tracking-wider uppercase">Type</TableHead>
              <TableHead className="py-3 text-xs font-medium tracking-wider uppercase">Color</TableHead>
              <TableHead className="py-3 text-xs font-medium tracking-wider uppercase">Size</TableHead>
              <TableHead className="text-center py-3 text-xs font-medium tracking-wider uppercase">Stock</TableHead>
              {showPending && <TableHead className="text-center py-3 text-xs font-medium tracking-wider uppercase">Pending</TableHead>}
              <TableHead className="pr-6 text-right py-3 text-xs font-medium tracking-wider uppercase">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedCaskets.length === 0 ? (
              <TableRow><TableCell colSpan={totalColumns} className="h-40 text-center text-muted-foreground py-4">No {title.toLowerCase()} found.</TableCell></TableRow>
            ) : (
              paginatedCaskets.map((casket: Casket) => {
                const isImported = checkIsImported(casket)
                const pending = jobOrders.filter((j: any) => j.casket?.id === casket.id && j.manufactured_casket?.status === "pending").length
                const completedJobs = jobOrders.filter((j: any) => j.casket?.id === casket.id && j.manufactured_casket?.status === "done").length
                let stockNum = Number((casket as Casket & { stock?: number | string | null }).stock ?? 0)
                if (!isImported) stockNum += completedJobs
                const ropNum = getReorderPoint(casket)

                return (
                  <TableRow key={casket.id} className="transition-colors hover:bg-muted/50 border-b border-muted/50 last:border-0">
                    <TableCell className="pl-6 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted"><Boxes className="h-4 w-4" /></div>
                        <span className="font-medium capitalize">{casket.type || "N/A"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="py-3 capitalize">{casket.color || "N/A"}</TableCell>
                    <TableCell className="py-3 capitalize">{casket.size || "N/A"}</TableCell>
                    <TableCell className="text-center py-3">
                      <div className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1">
                        <span className={cn("h-1.5 w-1.5 rounded-full", getStockDotColor(stockNum, ropNum))} />
                        <span className={cn("font-mono text-sm font-semibold", getStockColor(stockNum, ropNum))}>{stockNum}</span>
                      </div>
                    </TableCell>
                    {showPending && (
                      <TableCell className="text-center py-3 font-medium">{pending}</TableCell>
                    )}
                    <TableCell className="pr-6 py-3 text-right space-x-2">
                      <Link to={`view/${casket.id}`}><Button variant="outline" size="sm"><Eye className="mr-1 h-3.5 w-3.5" /> View</Button></Link>
                      <Button variant="outline" size="sm" onClick={() => onAdjust(casket)}><RefreshCw className="mr-1 h-3.5 w-3.5" /> Adjust</Button>
                      {!isImported && <Button variant="default" size="sm" onClick={() => onRequest(casket.id, casket.type)}><Plus className="mr-1 h-3.5 w-3.5" /> Request</Button>}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </CardContent>

      {/* Pagination Footer */}
      {caskets.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-muted px-6 py-3 text-sm gap-3">
          <span className="text-muted-foreground">
            Showing {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, caskets.length)} of {caskets.length}
          </span>
          <Pagination className="mx-0 w-auto justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={page <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
              <PaginationItem>
                <span className="text-sm font-medium text-muted-foreground px-4">
                  Page {page} of {totalPages}
                </span>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext 
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className={page >= totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </Card>
  )
}

export default function CasketCatalog({ caskets, jobOrders, workers, onRequest, onAdjust, onWorkerSelect, onSearch }: CasketCatalogProps) {
  const [search, setSearch] = useState("")
  const term = search.trim().toLowerCase()
  const isSearching = term.length > 0

  const filteredCaskets = useMemo(() => {
    // 1. Filter by search
    let result = caskets
    if (isSearching) {
      result = result.filter((c) => c.type?.toLowerCase().includes(term) || c.color?.toLowerCase().includes(term) || c.size?.toLowerCase().includes(term))
    }
    
    // 2. ✅ Sort Alphabetically by Type
    return [...result].sort((a, b) => 
      (a.type || "").localeCompare(b.type || "", undefined, { sensitivity: 'base' })
    )
  }, [caskets, term, isSearching])

  const manufacturedCaskets = useMemo(() => filteredCaskets.filter((c) => !checkIsImported(c)), [filteredCaskets])
  const importedCaskets = useMemo(() => filteredCaskets.filter((c) => checkIsImported(c)), [filteredCaskets])

  const filteredWorkers = useMemo(() => {
    if (!isSearching) return []
    return workers.filter((w) => `${w.f_name} ${w.l_name}`.toLowerCase().includes(term)).slice(0, 8)
  }, [workers, term, isSearching])

  return (
    <div className="space-y-5">
      <div className="relative w-full max-w-xl">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={(e) => { setSearch(e.target.value); onSearch?.(e.target.value); }} placeholder="Search casket type, color, size, or worker name..." className="h-10 pl-9" />
      </div>

      {isSearching && filteredWorkers.length > 0 && (
        <Card className="gap-0 py-0 border-blue-500/20 shadow-sm">
          <CardHeader className="bg-blue-500/5 px-6 py-3 border-b"><CardTitle className="text-sm font-semibold text-blue-600 flex items-center gap-2"><User className="h-4 w-4" />Workers Found ({filteredWorkers.length})</CardTitle></CardHeader>
          <CardContent className="p-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {filteredWorkers.map((worker) => (
              <div key={worker.id} className="flex cursor-pointer items-center gap-3 rounded-lg border bg-card p-3 hover:shadow-md" onClick={() => onWorkerSelect(worker)}>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500/10 text-blue-500"><User className="h-5 w-5" /></div>
                <div><p className="text-sm font-medium">{worker.f_name} {worker.l_name}</p><p className="text-xs text-muted-foreground">View history</p></div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        <CasketTable 
          title="Manufactured Caskets" 
          icon={<Factory className="h-4 w-4 text-blue-500" />} 
          caskets={manufacturedCaskets} 
          jobOrders={jobOrders} 
          onRequest={onRequest} 
          onAdjust={onAdjust} 
          showPending={true} 
        />

        <CasketTable 
          title="Imported Caskets" 
          icon={<Ship className="h-4 w-4 text-orange-500" />} 
          caskets={importedCaskets} 
          jobOrders={jobOrders} 
          onRequest={onRequest} 
          onAdjust={onAdjust} 
          showPending={false} 
        />
      </div>
    </div>
  )
}
