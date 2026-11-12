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
import {
  Package,
  Eye,
  Pencil,
  Edit,
  Search,
  X,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react"
import type { ItemDetailPagination } from "@/types/inventory.type.ts"
import { AxiosError } from "axios"
import { toast } from "sonner"
import { fetchItems } from "@/services/inventory.service.ts"
import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type SetStateAction,
} from "react"
import { Link, useSearchParams } from "react-router-dom"
import type { ItemDetail } from "@/types/purchasing.type"
import { ItemImage } from "@/components/inventory/items/ItemImage"
import { cn } from "@/lib/utils"

export function InventoryTable({
  items,
  setItems,
  setCurrentItem,
  setOpenAdjust,
  setOpenUpdate,
  onSearch,
  onSort,
  initialSearch = "",
}: {
  items: ItemDetailPagination
  setItems: React.Dispatch<SetStateAction<ItemDetailPagination>>
  setCurrentItem: React.Dispatch<SetStateAction<ItemDetail | null>>
  setOpenAdjust: React.Dispatch<SetStateAction<boolean>>
  setOpenUpdate: React.Dispatch<SetStateAction<boolean>>
  onSearch?: (term: string) => void
  onSort?: (field: string) => void
  initialSearch?: string
}) {
  const [searchParams] = useSearchParams()
  const { data } = items

  const sort = searchParams.get("sort") ?? ""
  const dir = searchParams.get("dir") ?? ""

  const [page, setPage] = useState<number>(
    Number(searchParams.get("page") || 1)
  )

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
    switch (type) {
      case "standard":
        return "default"
      case "casket":
        return "secondary"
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

  // Purely visual helper — mirrors getStockColor thresholds
  const getStockDotColor = (stock: number, rop: number) => {
    if (stock <= 0) return "bg-red-500"
    if (stock <= rop) return "bg-orange-500"
    return "bg-green-500"
  }

  const buildQueryString = (pageNum: number): string => {
    const params = new URLSearchParams()

    if (pageNum > 1) {
      params.set("page", String(pageNum))
    }

    const searchVal = searchParams.get("search")
    if (searchVal) {
      params.set("search", searchVal)
    }

    const sortVal = searchParams.get("sort")
    if (sortVal) {
      params.set("sort", sortVal)
    }

    const dirVal = searchParams.get("dir")
    if (dirVal) {
      params.set("dir", dirVal)
    }

    const wakeVal = searchParams.get("wake")
    if (wakeVal) {
      params.set("wake", wakeVal)
    }

    const query = params.toString()
    return query ? `?${query}` : ""
  }

  async function fetchItemsWithFilters(pageNum: number) {
    try {
      const queryString = buildQueryString(pageNum)
      const response = await fetchItems(queryString)
      setItems(response.data)
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response && axiosError.response?.status >= 400) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        toast.error(axiosError.response?.data?.message)
      }
    }
  }

  async function handlePageChange(url: string | null) {
    if (!url) return

    const urlObject = new URL(url)
    const newPage = Number(urlObject.searchParams.get("page") || 1)

    const queryString = buildQueryString(newPage)
    const newPath = urlObject.pathname + queryString
    window.history.replaceState(null, "", newPath)

    setPage(newPage)
    await fetchItemsWithFilters(newPage)
  }

  useEffect(() => {
    const newPage = Number(searchParams.get("page") || 1)
    if (newPage !== page) setPage(newPage)

    fetchItemsWithFilters(newPage)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const isEmpty = data.length === 0

  return (
    <div className="space-y-4">
      <Card className="gap-0 overflow-hidden py-0">
        {/* Header with title + search */}
        <CardHeader className="flex flex-col gap-4 border-b px-6 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base font-semibold">
            Inventory Items
          </CardTitle>

          <div className="relative mt-4 w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              ref={inputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={handleFocus}
              onBlur={handleBlur}
              placeholder="Search item number or name..."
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
                <SortableHead
                  label="Item Name"
                  field="name"
                  className="pl-6"
                  sort={sort}
                  dir={dir}
                  onSort={onSort}
                />
                <TableHead>
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Item Number
                  </span>
                </TableHead>
                <TableHead>
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Unit
                  </span>
                </TableHead>
                <SortableHead
                  label="Description"
                  field="description"
                  sort={sort}
                  dir={dir}
                  onSort={onSort}
                />
                <SortableHead
                  label="Stock"
                  field="stock"
                  className="text-center"
                  sort={sort}
                  dir={dir}
                  onSort={onSort}
                />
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
                  <TableCell colSpan={6} className="h-64 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="rounded-full bg-muted p-3">
                        <Package
                          className="h-6 w-6 text-muted-foreground"
                          strokeWidth={1.5}
                        />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          No Items Found
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {search
                            ? `Nothing matches "${search}".`
                            : "Your inventory is empty."}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                data.map((detail) => {
                  const stockNum = Number(detail.stock)
                  const ropNum = Number(detail.rop)

                  return (
                    <TableRow
                      key={detail.id}
                      className="group transition-colors hover:bg-muted/40"
                    >
                      <TableCell className="pl-6">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border bg-muted transition-colors group-hover:border-primary/30">
                            <ItemImage
                              path={detail.image}
                              alt={detail.item?.name || "Item image"}
                            />
                          </div>
                          <div>
                            <span className="font-medium">
                              {detail.item?.name || "N/A"}
                            </span>
                            {detail.item?.is_wake_item && (
                              <div className="mt-0.5">
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-primary/50 text-primary bg-primary/5">
                                  Wake Item
                                </Badge>
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {detail.item_number || "—"}
                      </TableCell>

                      <TableCell className="text-sm text-muted-foreground capitalize">
                        {detail.item?.unit || "N/A"}
                      </TableCell>

                      <TableCell className="max-w-xs">
                        <span className="line-clamp-1 text-sm text-muted-foreground">
                          {detail.description}
                        </span>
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
                            {stockNum.toFixed(2)}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Link to={detail.id}>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setCurrentItem(detail)
                              }}
                              className="cursor-pointer"
                            >
                              <Eye className="mr-1 h-3.5 w-3.5" />
                              View
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            onClick={() => {
                              setCurrentItem(detail)
                              setOpenAdjust(true)
                            }}
                            className="cursor-pointer"
                          >
                            <Pencil className="mr-1 h-3.5 w-3.5" />
                            Adjust
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setCurrentItem(detail)
                              setOpenUpdate(true)
                            }}
                            className="cursor-pointer border-orange-500 bg-orange-50 text-orange-600 hover:bg-orange-100 hover:text-orange-700 dark:bg-orange-950/30 dark:text-orange-400 dark:hover:bg-orange-950/50"
                          >
                            <Edit className="mr-1 h-3.5 w-3.5" />
                            Update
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
              Showing {items.from ?? 0}–{items.to ?? 0} of {items.total}
            </span>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="cursor-pointer"
                disabled={!items.prev_page_url}
                onClick={() => handlePageChange(items.prev_page_url)}
              >
                Previous
              </Button>

              <span className="text-muted-foreground">
                Page {items.current_page} of {items.last_page}
              </span>

              <Button
                size="sm"
                variant="outline"
                className="cursor-pointer"
                disabled={!items.next_page_url}
                onClick={() => handlePageChange(items.next_page_url)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}

function SortableHead({
  label,
  field,
  sort,
  dir,
  onSort,
  className,
}: {
  label: string
  field: string
  sort: string
  dir: string
  onSort?: (field: string) => void
  className?: string
}) {
  const active = sort === field

  return (
    <TableHead className={className}>
      <button
        type="button"
        onClick={() => onSort?.(field)}
        title={`Sort by ${label.toLowerCase()}`}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1 text-xs font-medium tracking-wider uppercase transition-colors hover:text-foreground",
          active ? "text-foreground" : "text-muted-foreground"
        )}
      >
        {label}
        {active ? (
          dir === "asc" ? (
            <ArrowUp className="h-3.5 w-3.5" />
          ) : (
            <ArrowDown className="h-3.5 w-3.5" />
          )
        ) : (
          <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
        )}
      </button>
    </TableHead>
  )
}
