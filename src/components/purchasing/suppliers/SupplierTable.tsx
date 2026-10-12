import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Supplier, SupplierPagination } from "@/types/purchasing.type.ts"
import * as React from "react"
import { Link } from "react-router-dom"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { destroySupplier } from "@/services/purchasing.service.ts"
import {
  Inbox,
  Loader2,
  Search,
  X,
  Info,
  Pencil,
  Trash2,
  Package,
  Building2,
} from "lucide-react"

interface Props {
  suppliers?: SupplierPagination | null
  initialSearch?: string
  onSearch?: (term: string) => void
  onPageChange?: (page: number) => void
  onRefresh?: () => void
  setOpenUpdate: React.Dispatch<React.SetStateAction<boolean>>
  setOpenView: React.Dispatch<React.SetStateAction<boolean>>
  setCurrentSupplier: React.Dispatch<React.SetStateAction<Supplier | null>>
}

const getInitials = (name: string) => {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

const SupplierTable = ({
  suppliers,
  initialSearch = "",
  onSearch,
  onPageChange,
  onRefresh,
  setOpenUpdate,
  setOpenView,
  setCurrentSupplier,
}: Props) => {
  const rows = suppliers?.data ?? []
  const pagination = suppliers ?? {
    current_page: 1,
    from: 0,
    to: 0,
    total: 0,
    last_page: 1,
    prev_page_url: null,
    next_page_url: null,
  }

  // ── Search state ──
  const [search, setSearch] = useState(initialSearch)
  const lastSubmittedRef = useRef(initialSearch)

  const inputRef = useRef<HTMLInputElement>(null)
  const wantsFocusRef = useRef(true)

  // Keep the input in sync when the search is reset externally (e.g. tab switch)
  useEffect(() => {
    if (initialSearch !== lastSubmittedRef.current) {
      setSearch(initialSearch)
      lastSubmittedRef.current = initialSearch
    }
  }, [initialSearch])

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

  // ── Delete dialog ──
  const [openDelete, setOpenDelete] = useState<boolean>(false)
  const [currentDeleteSupplier, setCurrentDeleteSupplier] =
    useState<Supplier | null>(null)
  const [deleting, setDeleting] = useState<boolean>(false)

  async function handleDelete() {
    setDeleting(true)
    try {
      const response = await destroySupplier(currentDeleteSupplier?.id ?? "")

      toast.success(response?.message)
      setCurrentDeleteSupplier(null)
      setOpenDelete(false)
      onRefresh?.()
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response && axiosError.response.status >= 400) {
        toast.error(
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error
          axiosError.response.data.message
        )
      }
    } finally {
      setDeleting(false)
    }
  }

  const isEmpty = rows.length === 0

  return (
    <>
      <Card className="gap-0 overflow-hidden pt-4">
        {/* Header with title + search */}
        <CardHeader className="flex flex-col gap-4 border-b px-6 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base font-semibold">Suppliers</CardTitle>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              ref={inputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={handleFocus}
              onBlur={handleBlur}
              placeholder="Search supplier name..."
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
          {isEmpty ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
                <Inbox
                  className="h-12 w-12 text-blue-500 dark:text-blue-400"
                  strokeWidth={1.5}
                />
              </div>

              <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
                No Suppliers Found
              </h3>

              <p className="text-sm text-gray-500 dark:text-gray-400">
                {search
                  ? `No suppliers match "${search}".`
                  : "Get started by adding your first supplier."}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="h-12 pl-6 font-semibold">
                    Supplier
                  </TableHead>
                  <TableHead className="h-12 font-semibold">Contact</TableHead>
                  <TableHead className="h-12 font-semibold">Since</TableHead>
                  <TableHead className="h-12 text-center font-semibold">
                    Items
                  </TableHead>
                  <TableHead className="h-12 pr-6 text-right font-semibold">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {rows.map((supplier) => {
                  return (
                    <TableRow
                      key={supplier.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <TableCell className="py-4 pl-6">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9 shrink-0">
                            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                              {getInitials(supplier.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {supplier.name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {supplier.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="min-w-0">
                          <p className="truncate text-sm">
                            {supplier.contact_person}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {supplier.contact_number}
                          </p>
                        </div>
                      </TableCell>

                      <TableCell className="py-4 text-sm text-muted-foreground">
                        {supplier.since}
                      </TableCell>

                      <TableCell className="py-4 text-center">
                        <Link
                          to={`${supplier.id}/items`}
                          className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-primary"
                        >
                          <Package className="h-4 w-4 text-muted-foreground" />
                          {supplier.total_items ?? 0}
                        </Link>
                      </TableCell>

                      <TableCell className="py-4 pr-6">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="cursor-pointer"
                            onClick={() => {
                              setCurrentSupplier(supplier)
                              setOpenView(true)
                            }}
                          >
                            <Info className="mr-1 h-4 w-4" />
                            View
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="cursor-pointer"
                            onClick={() => {
                              setCurrentSupplier(supplier)
                              setOpenUpdate(true)
                            }}
                          >
                            <Pencil className="mr-1 h-4 w-4" />
                            Edit
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            className="cursor-pointer"
                            onClick={() => {
                              setCurrentDeleteSupplier(supplier)
                              setOpenDelete(true)
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>

        {/* Pagination footer */}
        {!isEmpty && (
          <div className="flex items-center justify-between border-t px-6 py-3 text-sm">
            <span className="text-muted-foreground">
              Showing {pagination.from ?? 0}–{pagination.to ?? 0} of{" "}
              {pagination.total ?? 0}
            </span>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="cursor-pointer"
                disabled={!pagination.prev_page_url}
                onClick={() => onPageChange?.(pagination.current_page - 1)}
              >
                Previous
              </Button>

              <span className="text-muted-foreground">
                Page {pagination.current_page} of {pagination.last_page}
              </span>

              <Button
                size="sm"
                variant="outline"
                className="cursor-pointer"
                disabled={!pagination.next_page_url}
                onClick={() => onPageChange?.(pagination.current_page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Delete confirmation */}
      <Dialog open={openDelete} onOpenChange={setOpenDelete}>
        <DialogContent className="max-w-md gap-0 overflow-hidden p-0 sm:max-w-lg">
          <div className="border-b px-6 pt-6 pb-4">
            <DialogHeader>
              <div className="flex items-start gap-4">
                <div className="min-w-0 flex-1">
                  <DialogTitle className="text-xl font-bold tracking-tight">
                    Delete Supplier
                  </DialogTitle>
                  <DialogDescription className="mt-1 text-sm text-muted-foreground">
                    Are you sure you want to delete "
                    {currentDeleteSupplier?.name}
                    "? This action cannot be undone.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
          </div>

          <div className="px-6 py-5">
            <div className="rounded-lg border bg-card p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-muted/50 p-2">
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-muted-foreground">
                    You are about to delete:
                  </p>
                  <p className="truncate font-semibold">
                    {currentDeleteSupplier?.name}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                <div className="flex items-center gap-2">
                  <Package className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    Total Items
                  </span>
                </div>
                <span className="text-sm font-semibold">
                  {currentDeleteSupplier?.total_items || 0}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                <div className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Status</span>
                </div>
                <span className="text-sm font-semibold capitalize">
                  {currentDeleteSupplier?.status || "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="border-t px-6 py-4">
            <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={() => setOpenDelete(false)}
                className="w-full cursor-pointer sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                className="w-full cursor-pointer gap-2 sm:w-auto"
                onClick={handleDelete}
                disabled={deleting}
              >
                <Trash2 className="h-4 w-4" />
                {deleting ? <Loader2 className="animate-spin" /> : "Delete"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default SupplierTable
