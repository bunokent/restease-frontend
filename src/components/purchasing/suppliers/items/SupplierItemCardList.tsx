import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Edit, Inbox, Plus, Search, Trash2, X } from "lucide-react"
import type {
  ItemDetail,
  SuplierItemPagination,
  UpdateSupplierItemRequest,
} from "@/types/purchasing.type.ts"
import { type AxiosError } from "axios"
import {
  destroySupplierItem,
  updateSupplierItemPrice,
} from "@/services/purchasing.service.ts"
import { Link, useParams, useRevalidator } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { toast } from "sonner"
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react"

interface SupplierItemCardListProps {
  pagination: SuplierItemPagination
  onPageChange?: (page: number) => void
  onSearch?: (term: string) => void
  initialSearch?: string
}

export function SupplierItemCardList({
  pagination,
  onPageChange,
  onSearch,
  initialSearch = "",
}: SupplierItemCardListProps) {
  const params = useParams()
  const { user } = useAuth()
  const [items, setItems] = useState<ItemDetail[]>(pagination.data)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(pagination.data)
  }, [pagination.data])

  const [data, setData] = useState<UpdateSupplierItemRequest>({
    supplier_item_id: "",
    price: undefined,
  })
  const [isEditDialogOpen, setIsEditDialogOpen] = useState<boolean>(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false)
  const [deleteIndex, setDeleteIndex] = useState<number>(0)
  const [errors, setErrors] = useState<Record<string, string[]> | null>()
  const revalidator = useRevalidator()

  // ── Search state + debounce + focus preservation ──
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

  // Keep input in sync when parent (URL) changes — e.g. back/forward nav
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSearch(initialSearch)
    lastSubmittedRef.current = initialSearch
  }, [initialSearch])

  const handleClearSearch = () => {
    setSearch("")
    lastSubmittedRef.current = ""
    onSearch?.("")
    wantsFocusRef.current = true
    inputRef.current?.focus()
  }

  async function handleDelete(supplierItemId: string) {
    try {
      const response = await destroySupplierItem(
        params.id ?? "",
        supplierItemId
      )
      toast.success(response.message ?? "Success.")
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response && axiosError.response.status >= 400) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        toast.error(axiosError.response?.data.messsage)
      }
    }
  }

  const handleEditClick = (id: string, currentPrice: number) => {
    setData({ supplier_item_id: id, price: currentPrice })
    setIsEditDialogOpen(true)
    setErrors(null)
  }

  function handlePriceInput(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setData((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSave() {
    try {
      const response = await updateSupplierItemPrice(params.id ?? "", data)
      toast.success(response.message ?? "Success.")
      setItems(response.data)
      setErrors(null)
      setIsEditDialogOpen(false)
      revalidator.revalidate()
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response) {
        if (axiosError.response.status === 404) {
          toast.error(
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error
            axiosError.response?.data.messsage ?? "Something went wrong."
          )
        }
        if (axiosError.response.status === 422) {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error
          setErrors(axiosError.response?.data.errors)
        }
      }
    }
  }

  const currentItem = items.find(
    (item) => item.pivot?.id === data.supplier_item_id
  )
  const currentItemDelete = items.find((_, index) => index === deleteIndex)

  const isEmpty = items.length === 0
  const showPagination = pagination.total > 0

  const roleSegment =
    user?.active_role === "property_custodian" ? "pc" : user?.active_role

  // ── Search input (reused in header + empty state) ──
  const searchInput = (
    <div className="relative w-full sm:max-w-xs">
      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={inputRef}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder="Search item name..."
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
  )

  // ── Empty state ──
  if (isEmpty) {
    return (
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="flex flex-col gap-4 border-b px-6 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base font-semibold">
            Supplier Items
          </CardTitle>
          {searchInput}
        </CardHeader>

        <CardContent className="p-0">
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
              <Inbox
                className="h-12 w-12 text-blue-500 dark:text-blue-400"
                strokeWidth={1.5}
              />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
              {search ? "No items match your search" : "No items found"}
            </h3>
            <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
              {search
                ? `Nothing matches "${search}".`
                : "Get started by adding your first item"}
            </p>
            {!search && (
              <Link to="create">
                <Button className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none dark:focus:ring-offset-gray-900">
                  <Plus className="h-4 w-4" />
                  Add New Item
                </Button>
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card className="gap-0 overflow-hidden py-4">
        <CardHeader className="flex flex-col gap-4 border-b px-6 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base font-semibold">
            Supplier Items
          </CardTitle>
          {searchInput}
        </CardHeader>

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
                <TableHead className="text-right">
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Price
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
              {items.map((itemData, index) => {
                const { item, pivot, description, id } = itemData

                return (
                  <TableRow
                    key={id}
                    className="group transition-colors hover:bg-muted/40"
                  >
                    <TableCell className="pl-6">
                      {(() => {
                        const isCasket = item?.type === "casket"
                        const casketId = itemData.casket_id || itemData.casket?.id
                        const href = isCasket && casketId
                          ? `/${roleSegment}/inventory/caskets/${casketId}`
                          : `/${roleSegment}/inventory/items/${id}`
                        return (
                          <Link
                            to={href}
                            className="font-medium hover:text-primary hover:underline"
                          >
                            {item?.name ?? "—"}
                          </Link>
                        )
                      })()}
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={
                          (item?.type as string) === "consumable" ? "default" : "secondary"
                        }
                        className="capitalize"
                      >
                        {item?.type ?? "—"}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-sm text-muted-foreground capitalize">
                      {item?.unit ?? "—"}
                    </TableCell>

                    <TableCell className="max-w-xs">
                      <span className="line-clamp-1 text-sm text-muted-foreground">
                        {description || "No description"}
                      </span>
                    </TableCell>

                    <TableCell className="text-right">
                      <span className="font-mono text-sm font-semibold tabular-nums">
                        ₱{pivot?.price ?? "—"}
                      </span>
                      {item?.unit && (
                        <span className="ml-1 text-xs text-muted-foreground">
                          / {item.unit}
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="pr-6">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="cursor-pointer text-muted-foreground hover:text-orange-500"
                          onClick={() =>
                            handleEditClick(
                              String(pivot?.id ?? ""),
                              parseFloat(pivot?.price ?? "0")
                            )
                          }
                        >
                          <Edit className="mr-1 h-3.5 w-3.5" />
                          Edit Price
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="cursor-pointer text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => {
                            setIsDeleteDialogOpen(true)
                            setDeleteIndex(index)
                          }}
                        >
                          <Trash2 className="mr-1 h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>

        {/* ── Pagination footer ── */}
        {showPagination && (
          <div className="flex items-center justify-between border-t px-6 py-3 text-sm">
            <span className="text-muted-foreground">
              Showing {pagination.from ?? 0}–{pagination.to ?? 0} of{" "}
              {pagination.total}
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

      {/* ── Edit Price Dialog ── */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-106.25">
          <DialogHeader>
            <DialogTitle>Edit Price</DialogTitle>
            <DialogDescription>
              Update the price for this supplier item.
            </DialogDescription>
          </DialogHeader>

          {currentItem && (
            <div className="my-2 rounded-md border bg-muted/50 p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">{currentItem.item?.name}</span>
                <span className="text-sm text-muted-foreground">
                  ₱{currentItem.pivot?.price}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {currentItem.description || "No description"}
              </p>
            </div>
          )}

          <Separator className="my-2" />

          <div className="grid gap-4 py-2">
            <div className="flex flex-col justify-start gap-2">
              <Label htmlFor="edit-price" className="text-right">
                New Price
              </Label>
              {errors?.price && (
                <p className="text-sm text-red-400">{errors.price}</p>
              )}
              <Input
                id="edit-price"
                name="price"
                type="number"
                step="0.01"
                min="0"
                value={data.price ?? ""}
                onChange={handlePriceInput}
                className="col-span-3"
              />
            </div>
          </div>

          <DialogFooter className="flex gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={currentItem?.pivot?.price === String(data.price ?? "")}
            >
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation ── */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-106.25">
          <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this item?
            </DialogDescription>
          </DialogHeader>

          {currentItemDelete && (
            <div className="my-2 rounded-md border bg-muted/50 p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">
                  {currentItemDelete.item?.name}
                </span>
                <span className="text-sm text-muted-foreground">
                  ₱{currentItemDelete.pivot?.price}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {currentItemDelete.description || "No description"}
              </p>
            </div>
          )}

          <DialogFooter>
            <div className="flex gap-4">
              <Button
                variant="outline"
                className="cursor-pointer"
                onClick={() => setIsDeleteDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                className="cursor-pointer"
                onClick={() => {
                  setItems((prev) =>
                    prev.filter((_, index) => index !== deleteIndex)
                  )
                  handleDelete(String(currentItemDelete?.pivot?.id ?? ""))
                  setIsDeleteDialogOpen(false)
                }}
              >
                Confirm
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
