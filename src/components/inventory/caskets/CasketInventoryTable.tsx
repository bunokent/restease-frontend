import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Boxes, Eye, RefreshCw, Search, X } from "lucide-react"
import type { Casket, CasketPagination } from "@/types/inventory.type.ts"
import { AxiosError } from "axios"
import { toast } from "sonner"
import { fetchCaskets } from "@/services/inventory.service.ts"
import { AdjustCasketInventoryDialog } from "./AdjustCasketInventoryDialog"
import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type SetStateAction,
} from "react"
import { Link, useSearchParams } from "react-router-dom"
import { cn } from "@/lib/utils"

export function CasketInventoryTable({
  caskets,
  setCaskets,
  onSearch,
  initialSearch = "",
}: {
  caskets: CasketPagination
  setCaskets: React.Dispatch<SetStateAction<CasketPagination>>
  onSearch?: (term: string) => void
  initialSearch?: string
}) {
  const [searchParams] = useSearchParams()
  const { data } = caskets

  const [page, setPage] = useState<number>(
    Number(searchParams.get("page") || 1)
  )
  const [openAdjust, setOpenAdjust] = useState(false)
  const [selectedCasket, setSelectedCasket] = useState<Casket | null>(null)

  // ── Search state (local) ──
  const [search, setSearch] = useState(initialSearch)
  const lastSubmittedRef = useRef(initialSearch)

  const inputRef = useRef<HTMLInputElement>(null)
  const wantsFocusRef = useRef(true)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useLayoutEffect(() => {
    const el = inputRef.current
    if (!el) return

    if (wantsFocusRef.current && document.activeElement !== el) {
      const pos = el.selectionStart ?? el.value.length
      el.focus()
      try {
        el.setSelectionRange(pos, pos)
      } catch {
        // ignore
      }
    }
  })

  const handleFocus = () => {
    wantsFocusRef.current = true
  }

  const handleBlur = () => {
    wantsFocusRef.current = false
  }

  // Debounced autosearch
  useEffect(() => {
    if (search === lastSubmittedRef.current) return

    const timeout = setTimeout(() => {
      const value = search.trim()
      lastSubmittedRef.current = value
      onSearch?.(value)
    }, 400)

    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const handleClearSearch = () => {
    setSearch("")
    lastSubmittedRef.current = ""
    onSearch?.("")
    wantsFocusRef.current = true
    inputRef.current?.focus()
  }

  const getTypeBadgeVariant = (type: string) => {
    switch (type.toLowerCase()) {
      case "wood":
        return "default"
      case "metal":
        return "secondary"
      case "steel":
        return "outline"
      default:
        return "outline"
    }
  }

  // red when out of stock, orange when > 0 and <= rop, green when above rop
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

  // Caskets no longer carry their own reorder point. Purchased caskets are
  // measured against the linked item's ROP; manufactured caskets against
  // their manufacturing point.
  const getReorderPoint = (casket: Casket) => {
    if (casket.is_purchasable && casket.item_detail?.rop != null) {
      return Number(casket.item_detail.rop)
    }
    return Number(casket.mfg_point ?? 0)
  }

  async function fetchCasketsWithFilters(pageNum: number) {
    try {
      const response = await fetchCaskets(search.trim(), pageNum)
      setCaskets(response.data)
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response && axiosError.response?.status >= 400) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        toast.error(axiosError.response?.data?.message)
      }
    }
  }

  async function handlePageChange(newPage: number) {
    setPage(newPage)

    const params = new URLSearchParams(searchParams)
    if (newPage > 1) {
      params.set("page", String(newPage))
    } else {
      params.delete("page")
    }

    const newUrl = `${window.location.pathname}?${params.toString()}`
    window.history.replaceState(null, "", newUrl)

    await fetchCasketsWithFilters(newPage)
  }

  useEffect(() => {
    const newPage = Number(searchParams.get("page") || 1)
    if (newPage !== page) setPage(newPage)

    fetchCasketsWithFilters(newPage)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const isEmpty = data.length === 0

  return (
    <div className="space-y-4">
      <Card className="gap-0 overflow-hidden py-0">
        {/* Header with title + search */}
        <CardHeader className="flex flex-col gap-4 border-b px-6 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base font-semibold">
            Casket Inventory
          </CardTitle>

          <div className="relative mt-4 w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              ref={inputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={handleFocus}
              onBlur={handleBlur}
              placeholder="Search casket type..."
              className="h-9 pr-9 pl-9"
            />

            {search && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="pl-6">
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Type
                  </span>
                </TableHead>
                <TableHead>
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Color
                  </span>
                </TableHead>
                <TableHead>
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Size
                  </span>
                </TableHead>
                <TableHead className="text-center">
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Stock
                  </span>
                </TableHead>
                <TableHead className="pr-6 text-right">
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Actions
                  </span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isEmpty ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-64 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="rounded-full bg-muted p-3">
                        <Boxes
                          className="h-6 w-6 text-muted-foreground"
                          strokeWidth={1.5}
                        />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          No Caskets Found
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {search
                            ? `Nothing matches "${search}".`
                            : "Your casket inventory is empty."}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                data.map((casket) => {
                  const stockNum = Number(casket.stock)
                  const ropNum = getReorderPoint(casket)

                  return (
                    <TableRow
                      key={casket.id}
                      className="group transition-colors hover:bg-muted/40"
                    >
                      <TableCell className="pl-6">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                            <Boxes className="h-4 w-4" />
                          </div>
                          <Badge
                            variant={getTypeBadgeVariant(casket.type || "")}
                            className="capitalize"
                          >
                            {casket.type || "N/A"}
                          </Badge>
                        </div>
                      </TableCell>

                      <TableCell className="text-sm text-muted-foreground capitalize">
                        {casket.color || "N/A"}
                      </TableCell>

                      <TableCell className="text-sm text-muted-foreground capitalize">
                        {casket.size || "N/A"}
                      </TableCell>

                      <TableCell className="text-center">
                        <div className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1">
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              getStockDotColor(stockNum, ropNum)
                            )}
                          />
                          <span
                            className={cn(
                              "font-mono text-sm font-semibold tabular-nums",
                              getStockColor(stockNum, ropNum)
                            )}
                          >
                            {stockNum}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Link to={String(casket.id)}>
                            <Button
                              variant="outline"
                              size="sm"
                              className="cursor-pointer"
                            >
                              <Eye className="mr-1 h-3.5 w-3.5" />
                              View
                            </Button>
                          </Link>
                          <Button
                            variant="outline"
                            size="sm"
                            className="cursor-pointer"
                            onClick={() => {
                              setSelectedCasket(casket)
                              setOpenAdjust(true)
                            }}
                          >
                            <RefreshCw className="mr-1 h-3.5 w-3.5" />
                            Adjust
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>

        {/* Pagination footer — only show when there is data */}
        {!isEmpty && (
          <div className="flex items-center justify-between border-t px-6 py-3 text-sm">
            <span className="text-muted-foreground">
              Showing {caskets.from ?? 0}–{caskets.to ?? 0} of {caskets.total}
            </span>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="cursor-pointer"
                disabled={caskets.current_page <= 1}
                onClick={() => handlePageChange(caskets.current_page - 1)}
              >
                Previous
              </Button>

              <span className="text-muted-foreground">
                Page {caskets.current_page} of {caskets.last_page}
              </span>

              <Button
                size="sm"
                variant="outline"
                className="cursor-pointer"
                disabled={caskets.current_page >= caskets.last_page}
                onClick={() => handlePageChange(caskets.current_page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      <AdjustCasketInventoryDialog
        open={openAdjust}
        setOpen={setOpenAdjust}
        currentCasket={selectedCasket}
      />
    </div>
  )
}
