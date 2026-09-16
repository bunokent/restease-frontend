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
import { Card, CardContent } from "@/components/ui/card.tsx"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination.tsx"
import { Package, Eye, Pencil, Edit } from "lucide-react"
import type { ItemDetailPagination } from "@/types/inventory.type.ts"
import { AxiosError } from "axios"
import { toast } from "sonner"
import { fetchItems } from "@/services/inventory.service.ts"
import React, { useEffect, useState, type SetStateAction } from "react"
import { Link, useSearchParams } from "react-router-dom"
import type { ItemDetail } from "@/types/purchasing.type"
import { cn } from "@/lib/utils"

export function InventoryTable({
  items,
  setItems,
  setCurrentItem,
  setOpenAdjust,
  setOpenUpdate,
}: {
  items: ItemDetailPagination
  setItems: React.Dispatch<SetStateAction<ItemDetailPagination>>
  setCurrentItem: React.Dispatch<SetStateAction<ItemDetail | null>>
  setOpenAdjust: React.Dispatch<SetStateAction<boolean>>
  setOpenUpdate: React.Dispatch<SetStateAction<boolean>>
}) {
  const [searchParams] = useSearchParams()
  const { data, links } = items

  const [page, setPage] = useState<number>(
    Number(searchParams.get("page") || 1)
  )

  const getTypeBadgeVariant = (type: string) => {
    switch (type) {
      case "fixed":
        return "default"
      case "consumable":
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
  }, [searchParams])

  return (
    <div className="space-y-4">
      {/* Table card — py-0 gap-0 removes the Card's default padding */}
      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="pl-6">
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Item Name
                  </span>
                </TableHead>
                <TableHead>
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Type
                  </span>
                </TableHead>
                <TableHead>
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Unit
                  </span>
                </TableHead>
                <TableHead>
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Description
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
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-48 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                        <Package className="h-7 w-7 text-muted-foreground/60" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-medium">No items found</p>
                        <p className="text-sm text-muted-foreground">
                          Your inventory is empty or matches no results.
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
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                            <Package className="h-4 w-4" />
                          </div>
                          <span className="font-medium">
                            {detail.item?.name || "N/A"}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant={getTypeBadgeVariant(detail.item?.type || "")}
                          className="capitalize"
                        >
                          {detail.item?.type || "N/A"}
                        </Badge>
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
      </Card>

      {/* Pagination */}
      <div className="flex justify-end">
        <Pagination>
          <PaginationContent>
            {links.map((link, index) => {
              if (link.label.includes("Previous")) {
                return (
                  <PaginationItem key={index}>
                    <PaginationPrevious
                      onClick={() => handlePageChange(link.url || null)}
                      className={
                        !link.url
                          ? "pointer-events-none opacity-50"
                          : "cursor-pointer"
                      }
                    />
                  </PaginationItem>
                )
              }

              if (link.label.includes("Next")) {
                return (
                  <PaginationItem key={index}>
                    <PaginationNext
                      onClick={() => handlePageChange(link.url || null)}
                      className={
                        !link.url
                          ? "pointer-events-none opacity-50"
                          : "cursor-pointer"
                      }
                    />
                  </PaginationItem>
                )
              }

              if (link.label === "...") {
                return (
                  <PaginationItem key={index}>
                    <PaginationEllipsis />
                  </PaginationItem>
                )
              }

              return (
                <PaginationItem key={index}>
                  <PaginationLink
                    onClick={() => handlePageChange(link.url || null)}
                    isActive={link.active}
                  >
                    {link.label}
                  </PaginationLink>
                </PaginationItem>
              )
            })}
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  )
}
