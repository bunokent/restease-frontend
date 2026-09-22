import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DateTimePicker } from "@/components/ui/datetime-picker"
import {
  Trash2,
  RotateCcw,
  Package,
  Truck,
  FileCheck2,
  AlertCircle,
  Building2,
  CalendarDays,
  Hash,
  Loader2,
} from "lucide-react"
import type {
  PurchaseOrder,
  CreateDeliveryRequest,
} from "@/types/purchasing.type"
import { toast } from "sonner"
import { AxiosError } from "axios"
import {
  createDelivery,
  fetchCreateDeliveryIndex,
} from "@/services/purchasing.service"
import { cn } from "@/lib/utils"

interface Props {
  purchase_order_id: string
  open?: boolean
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>
}

interface ApiErrorResponse {
  message: string
  errors?: Record<string, string[]>
}

const BORDERED =
  "border-collapse [&_th]:border [&_th]:border-border [&_td]:border [&_td]:border-border"

const statusClass = (s: string) =>
  ({
    active:
      "border-green-500/40 bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400",
    inactive:
      "border-gray-400/40 bg-gray-100 text-gray-600 dark:bg-gray-800/40 dark:text-gray-400",
    suspended:
      "border-red-500/40 bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400",
    pending:
      "border-amber-500/40 bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400",
  })[s] ?? "border-border bg-muted text-muted-foreground"

const dotClass = (s: string) =>
  ({
    active: "bg-green-500",
    inactive: "bg-gray-400",
    suspended: "bg-red-500",
    pending: "bg-amber-500",
  })[s] ?? "bg-muted-foreground"

function buildInitial(po: PurchaseOrder): CreateDeliveryRequest {
  return {
    purchase_order_id: po.id,
    delivery_person: "",
    delivered_at: "",
    delivery_number: "",
    delivery_items: (po.purchase_items ?? []).map((pi) => ({
      purchase_item_id: pi.id,
      quantity: Number(pi.remaining_quantity ?? pi.quantity),
    })),
  }
}

export function CreateDeliveryFormDialog({
  purchase_order_id,
  open = true,
  setOpen,
}: Props) {
  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [payload, setPayload] = useState<CreateDeliveryRequest | null>(null)
  const [removedIds, setRemovedIds] = useState<number[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState<CreateDeliveryRequest | null>(null)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)

  // ── Fetch the PO whenever the dialog opens with a new id ──
  useEffect(() => {
    if (!open || !purchase_order_id) return

    let cancelled = false

    const load = async () => {
      setLoading(true)
      setLoadError(null)
      try {
        const res = await fetchCreateDeliveryIndex(purchase_order_id)
        const po = (res?.data ?? res) as PurchaseOrder

        if (cancelled) return

        setPurchaseOrder(po)
        setPayload(buildInitial(po))
      } catch (error) {
        if (cancelled) return

        const axiosError = error as AxiosError<{ message?: string }>
        const msg =
          axiosError.response?.data?.message ??
          "Failed to load purchase order details."
        setLoadError(msg)
        toast.error(msg)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [open, purchase_order_id])

  const info = (id: number) => {
    const pi = purchaseOrder?.purchase_items?.find((p) => p.id === id)
    return {
      name: pi?.item_detail?.item?.name ?? "—",
      description: pi?.item_detail?.description ?? "—",
      unit: pi?.item_detail?.item?.unit ?? "",
      ordered: Number(pi?.quantity ?? 0),
      remaining: Number(pi?.remaining_quantity ?? pi?.quantity ?? 0),
    }
  }

  const errorFor = (key: string): string | undefined => {
    const messages = errors?.[key]
    return Array.isArray(messages) && messages.length > 0
      ? messages[0]
      : undefined
  }

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev || !prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const close = (v: boolean) => {
    setOpen?.(v)
    if (!v) {
      setPayload(null)
      setPurchaseOrder(null)
      setRemovedIds([])
      setErrors(null)
      setCreated(null)
      setLoadError(null)
    }
  }

  const updateItem = (
    id: number,
    patch: Partial<CreateDeliveryRequest["delivery_items"][number]>,
    errorKey?: string
  ) => {
    if (errorKey) clearError(errorKey)
    setPayload((p) =>
      p
        ? {
            ...p,
            delivery_items: p.delivery_items.map((it) =>
              it.purchase_item_id === id ? { ...it, ...patch } : it
            ),
          }
        : p
    )
  }

  const remove = (id: number) => {
    setPayload((p) =>
      p
        ? {
            ...p,
            delivery_items: p.delivery_items.filter(
              (it) => it.purchase_item_id !== id
            ),
          }
        : p
    )
    setRemovedIds((p) => [...p, id])
  }

  const restore = (id: number) => {
    setPayload((p) =>
      p
        ? {
            ...p,
            delivery_items: [
              ...p.delivery_items,
              { purchase_item_id: id, quantity: info(id).remaining },
            ],
          }
        : p
    )
    setRemovedIds((p) => p.filter((x) => x !== id))
  }

  const handleSubmit = async () => {
    if (!payload) return

    setSubmitting(true)
    try {
      const res = await createDelivery(payload)

      setCreated({
        ...payload,
        delivery_items: payload.delivery_items.map((x) => ({ ...x })),
      })

      toast.success(res?.message ?? "Delivery created successfully.")
      setErrors(null)
      close(false)
    } catch (error) {
      const axiosError = error as AxiosError<ApiErrorResponse>

      if (axiosError.response && axiosError.response.status === 422) {
        setErrors(axiosError.response.data.errors ?? null)
      } else if (axiosError.response && axiosError.response.status >= 400) {
        toast.error(
          axiosError.response.data?.message ?? "Something went wrong."
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  const totalQty =
    created?.delivery_items.reduce((s, x) => s + x.quantity, 0) ?? 0
  const supplier = purchaseOrder?.supplier

  return (
    <div className="space-y-6">
      <Dialog open={open} onOpenChange={close}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-4xl">
          {loading || !purchaseOrder ? (
            // ── Loading / error state ──
            <div className="flex h-64 flex-col items-center justify-center gap-3">
              {loadError ? (
                <>
                  <AlertCircle className="h-8 w-8 text-destructive" />
                  <p className="text-sm text-muted-foreground">{loadError}</p>
                  <Button variant="outline" onClick={() => close(false)}>
                    Close
                  </Button>
                </>
              ) : (
                <>
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">
                    Loading purchase order…
                  </p>
                </>
              )}
            </div>
          ) : payload ? (
            <>
              {/* ---------- Header ---------- */}
              <DialogHeader className="space-y-0 border-b bg-gradient-to-b from-muted/60 to-muted/20 px-6 py-5 text-left">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-primary/20">
                    <Truck className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <DialogTitle className="text-lg font-semibold tracking-tight">
                      Create Delivery
                    </DialogTitle>
                    <DialogDescription className="mt-0.5 text-sm text-muted-foreground">
                      Record incoming goods against a purchase order.
                    </DialogDescription>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="flex items-center gap-2.5 rounded-md border bg-background/70 px-3 py-2">
                    <Hash className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <div className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                        Purchase Order
                      </div>
                      <div className="truncate font-mono text-sm font-semibold">
                        {purchaseOrder.po_number}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-md border bg-background/70 px-3 py-2">
                    <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                        Supplier
                      </div>
                      {supplier ? (
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold">
                            {supplier.name}
                          </span>
                          <Badge
                            variant="outline"
                            className={cn(
                              "h-5 shrink-0 gap-1 px-1.5 text-[10px] capitalize",
                              statusClass(supplier.status)
                            )}
                          >
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                dotClass(supplier.status)
                              )}
                            />
                            {supplier.status}
                          </Badge>
                        </div>
                      ) : (
                        <div className="text-sm text-muted-foreground">
                          No supplier
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-md border bg-background/70 px-3 py-2">
                    <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <div className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                        Order Details
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold">
                          {purchaseOrder.purchase_items?.length ?? 0} items
                        </span>
                        <span className="text-muted-foreground">
                          ·{" "}
                          {new Date(
                            purchaseOrder.po_date ?? purchaseOrder.created_at
                          ).toLocaleDateString("en-PH", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </DialogHeader>

              <div className="max-h-[70vh] space-y-6 overflow-y-auto px-6 py-5">
                {/* Delivery info */}
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="dn">
                        Delivery Number{" "}
                        <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="dn"
                        value={payload.delivery_number}
                        onChange={(e) => {
                          clearError("delivery_number")
                          setPayload((p) =>
                            p ? { ...p, delivery_number: e.target.value } : p
                          )
                        }}
                        aria-invalid={!!errorFor("delivery_number")}
                        className={cn(
                          errorFor("delivery_number") &&
                            "border-destructive focus-visible:ring-destructive/30"
                        )}
                        placeholder="e.g., DR-12345"
                      />
                      {errorFor("delivery_number") && (
                        <p className="text-[12px] text-destructive">
                          {errorFor("delivery_number")}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="da">
                        Delivered At <span className="text-destructive">*</span>
                      </Label>
                      <DateTimePicker
                        id="da"
                        value={payload.delivered_at}
                        invalid={!!errorFor("delivered_at")}
                        onChange={(iso) => {
                          clearError("delivered_at")
                          setPayload((p) =>
                            p ? { ...p, delivered_at: iso } : p
                          )
                        }}
                      />
                      {errorFor("delivered_at") && (
                        <p className="text-[12px] text-destructive">
                          {errorFor("delivered_at")}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dp">
                      Delivery Person{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="dp"
                      value={payload.delivery_person}
                      onChange={(e) => {
                        clearError("delivery_person")
                        setPayload((p) =>
                          p ? { ...p, delivery_person: e.target.value } : p
                        )
                      }}
                      aria-invalid={!!errorFor("delivery_person")}
                      className={cn(
                        errorFor("delivery_person") &&
                          "border-destructive focus-visible:ring-destructive/30"
                      )}
                      placeholder="Name of the person who delivered"
                    />
                    {errorFor("delivery_person") && (
                      <p className="text-[12px] text-destructive">
                        {errorFor("delivery_person")}
                      </p>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Active items */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-primary" />
                    <h3 className="text-sm font-semibold">Delivery Items</h3>
                    <Badge variant="secondary">
                      {payload.delivery_items.length} item(s)
                    </Badge>
                  </div>

                  {errorFor("delivery_items") && (
                    <p className="text-[12px] text-destructive">
                      {errorFor("delivery_items")}
                    </p>
                  )}

                  {payload.delivery_items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-10 text-center">
                      <Package className="h-8 w-8 text-muted-foreground/50" />
                      <p className="text-sm font-medium text-muted-foreground">
                        No items in this delivery
                      </p>
                      <p className="text-xs text-muted-foreground/70">
                        Restore an item from the removed list to include it.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-md border">
                      <Table className={BORDERED}>
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead>Item Details</TableHead>
                            <TableHead className="w-[90px] text-center">
                              Ordered
                            </TableHead>
                            <TableHead className="w-[100px] text-center">
                              Remaining
                            </TableHead>
                            <TableHead className="w-[180px]">
                              Delivered
                            </TableHead>
                            <TableHead className="w-[60px]" />
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {payload.delivery_items.map((it, index) => {
                            const i = info(it.purchase_item_id)
                            const qtyKey = `delivery_items.${index}.quantity`
                            const itemKey = `delivery_items.${index}.purchase_item_id`
                            const qtyError = errorFor(qtyKey)
                            const itemError = errorFor(itemKey)

                            return (
                              <TableRow
                                key={it.purchase_item_id}
                                className="hover:bg-transparent"
                              >
                                <TableCell className="align-top">
                                  <div className="font-medium">{i.name}</div>
                                  <div className="mt-0.5 text-xs text-muted-foreground">
                                    {i.description}
                                  </div>
                                  {itemError && (
                                    <p className="mt-1 text-[12px] text-destructive">
                                      {itemError}
                                    </p>
                                  )}
                                </TableCell>

                                <TableCell className="text-center align-top">
                                  <div className="font-semibold text-muted-foreground tabular-nums">
                                    {i.ordered}
                                  </div>
                                  <div className="text-[10px] tracking-wide text-muted-foreground/70 uppercase">
                                    {i.unit}
                                  </div>
                                </TableCell>

                                <TableCell className="bg-primary/5 text-center align-top">
                                  <div className="font-semibold text-primary tabular-nums">
                                    {i.remaining}
                                  </div>
                                  <div className="text-[10px] tracking-wide text-primary/70 uppercase">
                                    {i.unit}
                                  </div>
                                </TableCell>

                                <TableCell className="align-top">
                                  <Input
                                    type="number"
                                    min={1}
                                    max={i.remaining}
                                    value={it.quantity}
                                    onChange={(e) =>
                                      updateItem(
                                        it.purchase_item_id,
                                        { quantity: Number(e.target.value) },
                                        qtyKey
                                      )
                                    }
                                    aria-invalid={!!qtyError}
                                    className={cn(
                                      "h-8 w-full text-right tabular-nums",
                                      qtyError &&
                                        "border-destructive focus-visible:ring-destructive/30"
                                    )}
                                  />
                                  {qtyError && (
                                    <p className="mt-1 text-[12px] leading-tight text-destructive">
                                      {qtyError}
                                    </p>
                                  )}
                                </TableCell>

                                <TableCell className="text-center align-top">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                    onClick={() => remove(it.purchase_item_id)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>

                {/* Removed items */}
                {removedIds.length > 0 && (
                  <>
                    <Separator />
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-muted-foreground" />
                        <h3 className="text-sm font-semibold text-muted-foreground">
                          Removed Items
                        </h3>
                        <Badge
                          variant="outline"
                          className="text-muted-foreground"
                        >
                          {removedIds.length}
                        </Badge>
                      </div>
                      <div className="overflow-hidden rounded-md border">
                        <Table className={BORDERED}>
                          <TableHeader>
                            <TableRow className="hover:bg-transparent">
                              <TableHead>Item Details</TableHead>
                              <TableHead className="w-[90px] text-center">
                                Ordered
                              </TableHead>
                              <TableHead className="w-[100px] text-center">
                                Remaining
                              </TableHead>
                              <TableHead className="w-[140px] text-right">
                                Restore
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {removedIds.map((id) => {
                              const i = info(id)
                              return (
                                <TableRow
                                  key={id}
                                  className="text-muted-foreground hover:bg-transparent"
                                >
                                  <TableCell className="align-top">
                                    <div className="font-medium">{i.name}</div>
                                    <div className="mt-0.5 text-xs">
                                      {i.description}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-center align-top tabular-nums">
                                    <div className="font-semibold">
                                      {i.ordered}
                                    </div>
                                    <div className="text-xs">{i.unit}</div>
                                  </TableCell>
                                  <TableCell className="text-center align-top tabular-nums">
                                    <div className="font-semibold">
                                      {i.remaining}
                                    </div>
                                    <div className="text-xs">{i.unit}</div>
                                  </TableCell>
                                  <TableCell className="text-right align-top">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8 gap-1.5"
                                      onClick={() => restore(id)}
                                    >
                                      <RotateCcw className="h-3.5 w-3.5" /> Add
                                      back
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              )
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <DialogFooter className="border-t bg-muted/30 px-6 pt-4 pb-8">
                <Button
                  variant="outline"
                  onClick={() => close(false)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={submitting || payload.delivery_items.length === 0}
                >
                  {submitting ? "Creating…" : "Add Delivery"}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Created summary */}
      {created && purchaseOrder && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileCheck2 className="h-5 w-5 text-primary" /> Created Delivery
              Request
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <Badge variant="outline">{purchaseOrder.po_number}</Badge>
                {supplier && (
                  <span className="font-medium">{supplier.name}</span>
                )}
                <span className="text-muted-foreground">
                  Delivered by{" "}
                  <span className="font-medium text-foreground">
                    {created.delivery_person}
                  </span>
                </span>
                <span className="text-muted-foreground">
                  {new Date(created.delivered_at).toLocaleString("en-PH")}
                </span>
              </div>
              <Badge variant="secondary">{totalQty} delivered</Badge>
            </div>

            <div className="overflow-hidden rounded-md border">
              <Table className={BORDERED}>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Item Details</TableHead>
                    <TableHead className="w-[100px] text-right">Qty</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {created.delivery_items.map((it, j) => {
                    const i = info(it.purchase_item_id)
                    return (
                      <TableRow key={j} className="hover:bg-transparent">
                        <TableCell className="align-top">
                          <div className="font-medium">{i.name}</div>
                          <div className="mt-0.5 text-xs text-muted-foreground">
                            {i.description}
                          </div>
                        </TableCell>
                        <TableCell className="text-right align-top font-semibold tabular-nums">
                          {it.quantity}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default CreateDeliveryFormDialog
