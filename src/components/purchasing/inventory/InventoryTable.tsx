"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Package, Eye, Pencil } from "lucide-react"
import type { ItemDetailPagination } from "@/types/inventory.type.ts"
import { AxiosError } from "axios"
import { toast } from "sonner"
import { fetchItems } from "@/services/inventory.service.ts"
import { useState } from "react"
import { useSearchParams } from "react-router-dom"

export function InventoryTable({
  apiItems,
}: {
  apiItems: ItemDetailPagination
}) {
  const [items, setItems] = useState<ItemDetailPagination>(apiItems)
  const [param] = useSearchParams()
  const nameDir =
    param.get("sort-name") === "asc" || param.get("sort-name") === "desc"
      ? param.get("sort-name")
      : "asc"
  const descriptionDir =
    param.get("sort-description") === "asc" ||
    param.get("sort-description") === "desc"
      ? param.get("sort-description")
      : "asc"

  const { data, total, links } = items
  const [nameDirection, setNameDirection] = useState<string>(nameDir ?? "asc")
  const [descriptionDirection, setDescriptionDirection] = useState<string>(
    descriptionDir ?? "asc"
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

  const getStockColor = (stock: number) => {
    if (stock === 0) return "text-red-500"
    if (stock < 10) return "text-yellow-600"
    return "text-green-600"
  }

  const totalStock = data.reduce(
    (sum, detail) => sum + Number(detail.stock || 0),
    0
  )

  async function handlePageChange(url: string | null) {
    if (!url) return

    const urlObject = new URL(url)
    const pathName = urlObject.pathname
    const page = Number(urlObject.searchParams.get("page") ?? 1)
    const params = `?page=${page ?? 1}&sort-name=${nameDirection}&sort-description=${descriptionDirection}`

    window.history.replaceState(null, "", pathName + params)

    try {
      const response = await fetchItems(params)
      setItems(response.data)
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response) {
        if (axiosError.response.status >= 400) {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error
          toast.error(axiosError.response?.data?.message)
        }
      }
    }
  }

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
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-foreground">
              {totalStock.toFixed(2)}
            </span>
            <span className="hidden sm:inline">total stock</span>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead>Item Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-center">Stock</TableHead>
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
                      className={`font-medium ${getStockColor(Number(detail.stock))}`}
                    >
                      {Number(detail.stock).toFixed(2)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Button variant="outline" size="sm">
                        <Eye className="mr-1 h-3.5 w-3.5" />
                        View
                      </Button>
                      <Button size="sm">
                        <Pencil className="mr-1 h-3.5 w-3.5" />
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
