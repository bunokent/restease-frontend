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
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination.tsx"
import {
  Package,
  Eye,
  Pencil,
  Edit,
  ArrowDownAZ,
  ArrowUpZA,
} from "lucide-react"
import type { ItemDetailPagination } from "@/types/inventory.type.ts"
import { AxiosError } from "axios"
import { toast } from "sonner"
import { fetchItems } from "@/services/inventory.service.ts"
import React, { useEffect, useState, type SetStateAction } from "react"
import { Link, useSearchParams } from "react-router-dom"
import type { ItemDetail } from "@/types/purchasing.type"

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
  const { data, total, links } = items

  const getValidSort = (param: string | null): "asc" | "desc" | null => {
    if (param === "asc" || param === "desc") {
      return param
    }
    return null
  }

  const [sortBy, setSortBy] = useState<"name" | "description" | "stock" | null>(
    (searchParams.get("sort-by") as "name" | "description" | "stock" | null) ||
      null
  )
  const [direction, setDirection] = useState<"asc" | "desc" | null>(
    getValidSort(searchParams.get("direction"))
  )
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

  const getStockColor = (stock: number, rop: number) => {
    if (stock <= rop) return "text-red-500"
    if (stock <= rop + 10) return "text-orange-500"
    return "text-green-600"
  }

  const buildQueryString = (
    pageNum: number,
    sort: string | null,
    dir: string | null
  ): string => {
    const params = new URLSearchParams()

    if (pageNum > 1) {
      params.set("page", String(pageNum))
    }

    if (sort) {
      params.set("sort-by", sort)
    }

    if (dir) {
      params.set("direction", dir)
    }

    const query = params.toString()
    return query ? `?${query}` : ""
  }

  async function fetchItemsWithFilters(
    pageNum: number,
    sort: string | null,
    dir: string | null
  ) {
    try {
      const queryString = buildQueryString(pageNum, sort, dir)
      const response = await fetchItems(queryString)
      setItems(response.data)
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response?.status >= 400) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        toast.error(axiosError.response?.data?.message)
      }
    }
  }

  function handleSortChange(field: "name" | "description" | "stock") {
    let newSortBy = field
    let newDirection: "asc" | "desc" = "desc"

    if (sortBy === field && direction === "asc") {
      newDirection = "desc"
    } else if (sortBy === field && direction === "desc") {
      newDirection = "asc"
    }

    setSortBy(newSortBy)
    setDirection(newDirection)

    const queryString = buildQueryString(page, newSortBy, newDirection)
    const newPath = window.location.pathname + queryString
    window.history.replaceState(null, "", newPath)

    fetchItemsWithFilters(page, newSortBy, newDirection)
  }

  async function handlePageChange(url: string | null) {
    if (!url) return

    const urlObject = new URL(url)
    const newPage = Number(urlObject.searchParams.get("page") || 1)

    const queryString = buildQueryString(newPage, sortBy, direction)
    const newPath = urlObject.pathname + queryString
    window.history.replaceState(null, "", newPath)

    setPage(newPage)
    await fetchItemsWithFilters(newPage, sortBy, direction)
  }

  useEffect(() => {
    const newSortBy = searchParams.get("sort-by") as
      | "name"
      | "description"
      | "stock"
      | null
    const newDirection = getValidSort(searchParams.get("direction"))
    const newPage = Number(searchParams.get("page") || 1)

    if (newSortBy !== sortBy) setSortBy(newSortBy)
    if (newDirection !== direction) setDirection(newDirection)
    if (newPage !== page) setPage(newPage)

    fetchItemsWithFilters(newPage, newSortBy, newDirection)
  }, [searchParams])

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Inventory Items
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your inventory items and their variants
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Package className="h-4 w-4" />
            <span className="font-medium text-foreground">{total}</span>
            <span className="hidden sm:inline">total items</span>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead>
                <Button
                  variant="ghost"
                  onClick={() => handleSortChange("name")}
                  className="flex items-center gap-1"
                >
                  {sortBy === "name" && direction === "asc" && (
                    <ArrowDownAZ className="h-4 w-4" />
                  )}
                  {sortBy === "name" && direction === "desc" && (
                    <ArrowUpZA className="h-4 w-4" />
                  )}
                  Item Name
                </Button>
              </TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead>
                <Button
                  variant="ghost"
                  onClick={() => handleSortChange("description")}
                  className="flex items-center gap-1"
                >
                  {sortBy === "description" && direction === "asc" && (
                    <ArrowDownAZ className="h-4 w-4" />
                  )}
                  {sortBy === "description" && direction === "desc" && (
                    <ArrowUpZA className="h-4 w-4" />
                  )}
                  Description
                </Button>
              </TableHead>
              <TableHead className="text-center">
                <Button
                  variant="ghost"
                  onClick={() => handleSortChange("stock")}
                  className="flex items-center gap-1"
                >
                  {sortBy === "stock" && direction === "asc" && (
                    <ArrowDownAZ className="h-4 w-4" />
                  )}
                  {sortBy === "stock" && direction === "desc" && (
                    <ArrowUpZA className="h-4 w-4" />
                  )}
                  Stock
                </Button>
              </TableHead>
              <TableHead className="text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-32 text-center text-muted-foreground"
                >
                  <div className="flex flex-col items-center gap-2">
                    <Package className="h-8 w-8 opacity-50" />
                    <p>No items found.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              data.map((detail) => (
                <TableRow
                  key={detail.id}
                  className="transition-colors hover:bg-muted/50"
                >
                  <TableCell className="font-medium">
                    {detail.item?.name || "N/A"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={getTypeBadgeVariant(detail.item?.type || "")}
                      className="capitalize"
                    >
                      {detail.item?.type || "N/A"}
                    </Badge>
                  </TableCell>
                  <TableCell className="capitalize">
                    {detail.item?.unit || "N/A"}
                  </TableCell>
                  <TableCell>{detail.description}</TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant="secondary"
                      className={`font-medium ${getStockColor(
                        Number(detail.stock),
                        Number(detail.rop)
                      )}`}
                    >
                      {Number(detail.stock).toFixed(2)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-2">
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
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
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
