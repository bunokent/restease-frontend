// src/components/purchasing/deliveries/UpdateDeliveryFormDialog.tsx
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
import { AlertCircle, Loader2, Package, Truck } from "lucide-react"
import { toast } from "sonner"
import { type AxiosError } from "axios"
import {
  fetchUpdateDeliveryIndex,
  updateDelivery,
} from "@/services/purchasing.service"
import type {
  Delivery,
  PurchaseOrder,
  UpdateDeliveryRequest,
} from "@/types/purchasing.type"
import { cn } from "@/lib/utils"
import { DateTimePicker } from "@/components/ui/datetime-picker"
import { useRevalidator } from "react-router-dom"

interface Props {
  delivery_id: string
  open: boolean
  setOpen: (v: boolean) => void
}

const BORDERED =
  "border-collapse [&_th]:border [&_th]:border-border [&_td]:border [&_td]:border-border"

export function UpdateDeliveryFormDialog({
  delivery_id,
  open,
  setOpen,
}: Props) {
  const [delivery, setDelivery] = useState<Delivery | null>(null)
  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [form, setForm] = useState<UpdateDeliveryRequest | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)

  // ── Fetch delivery + PO when dialog opens ──
  useEffect(() => {
    if (!open || !delivery_id) return

    let cancelled = false

    const load = async () => {
      setLoading(true)
      setLoadError(null)

      try {
        const res = await fetchUpdateDeliveryIndex(delivery_id)
        if (cancelled) return

        const d = res.data.delivery as Delivery
        const po = res.data.purchase_order as PurchaseOrder

        setDelivery(d)
        setPurchaseOrder(po)

        setForm({
          delivery_person: d.delivery_person ?? "",
          delivered_at: d.delivered_at ?? "",
          delivery_number: d.delivery_number ?? "",
          delivery_items: (d.delivery_items ?? []).map((di) => ({
            id: di.id,
            purchase_item_id: di.purchase_item_id,
            quantity: di.quantity ?? 0,
            number_of_return: di.return_item?.quantity ?? 0,
            reason: di.return_item?.reason ?? "",
            resolution: di.return_item?.resolution ?? "",
          })),
        })
      } catch (err) {
        if (cancelled) return
        const axiosError = err as AxiosError<{ message?: string }>
        const msg =
          axiosError.response?.data?.message ?? "Failed to load delivery."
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
  }, [open, delivery_id])

  const errorFor = (key: string) => errors?.[key]?.[0]
  const clearError = (key: string) =>
    setErrors((prev) => {
      if (!prev?.[key]) return prev
      const next = { ...prev }
      delete next[key]
      return Object.keys(next).length ? next : null
    })

  const close = (v: boolean) => {
    setOpen(v)
    if (!v) {
      setForm(null)
      setDelivery(null)
      setPurchaseOrder(null)
      setErrors(null)
      setLoadError(null)
    }
  }

  const updateItem = (
    purchaseItemId: number,
    patch: Partial<UpdateDeliveryRequest["delivery_items"][number]>,
    errorKey?: string
  ) => {
    if (errorKey) clearError(errorKey)
    setForm((f) =>
      f
        ? {
            ...f,
            delivery_items: f.delivery_items.map((it) =>
              it.purchase_item_id === purchaseItemId ? { ...it, ...patch } : it
            ),
          }
        : f
    )
  }

  const revalidator = useRevalidator()
  const handleSubmit = async () => {
    if (!form) return

    setSubmitting(true)
    try {
      const res = await updateDelivery(delivery_id, form)

      toast.success(res?.message ?? "Delivery updated.")
      setErrors(null)
      close(false)
      revalidator.revalidate()
    } catch (err) {
      const axiosError = err as AxiosError<Record<string, string[]>>

      if (axiosError.response?.status === 422) {
        setErrors(axiosError.response.data.errors ?? null)
      } else if (
        axiosError.response?.status &&
        axiosError.response.status >= 400
      ) {
        toast.error("Something went wrong.")
      }
    } finally {
      setSubmitting(false)
    }
  }

  const info = (purchaseItemId: number) => {
    const pi = purchaseOrder?.purchase_items?.find(
      (p) => p.id === purchaseItemId
    )
    return {
      name: pi?.item_detail?.item?.name ?? "—",
      description: pi?.item_detail?.description ?? "—",
      unit: pi?.item_detail?.item?.unit ?? "",
      ordered: Number(pi?.quantity ?? 0),
      remaining: Number(pi?.remaining_quantity ?? pi?.quantity ?? 0),
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-4xl">
        {loading || !delivery || !form ? (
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
                  Loading delivery…
                </p>
              </>
            )}
          </div>
        ) : (
          <>
            <DialogHeader className="space-y-0 border-b bg-muted/30 px-6 py-5 text-left">
              <DialogTitle className="flex items-center gap-2 text-lg">
                <Truck className="h-5 w-5 text-primary" /> Update Delivery
              </DialogTitle>
              <DialogDescription>
                Adjust the delivery details below.
              </DialogDescription>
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
                      value={form.delivery_number}
                      onChange={(e) => {
                        clearError("delivery_number")
                        setForm((f) =>
                          f ? { ...f, delivery_number: e.target.value } : f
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
                      value={form.delivered_at ?? ""}
                      invalid={!!errorFor("delivered_at")}
                      disabled={submitting}
                      onChange={(iso) => {
                        clearError("delivered_at")
                        setForm((f) => (f ? { ...f, delivered_at: iso } : f))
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
                    Delivery Person <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="dp"
                    value={form.delivery_person}
                    onChange={(e) => {
                      clearError("delivery_person")
                      setForm((f) =>
                        f ? { ...f, delivery_person: e.target.value } : f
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

              {/* Delivery items */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold">Delivery Items</h3>
                  <Badge variant="secondary">
                    {form.delivery_items.length} item(s)
                  </Badge>
                </div>

                <div className="overflow-hidden rounded-md border">
                  <Table className={BORDERED}>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Item</TableHead>
                        <TableHead className="w-[100px] text-center">
                          Ordered
                        </TableHead>
                        <TableHead className="w-[120px]">Delivered</TableHead>
                        <TableHead className="w-[120px]">Returns</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {form.delivery_items.map((it, index) => {
                        const i = info(it.purchase_item_id)
                        const qtyKey = `delivery_items.${index}.quantity`
                        const retKey = `delivery_items.${index}.number_of_return`
                        const qtyError = errorFor(qtyKey)
                        const retError = errorFor(retKey)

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
                            </TableCell>

                            <TableCell className="text-center align-top tabular-nums">
                              <div className="font-semibold text-muted-foreground">
                                {i.ordered}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {i.unit}
                              </div>
                            </TableCell>

                            <TableCell className="align-top">
                              <Input
                                type="number"
                                min={1}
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
                                  "h-8 text-right tabular-nums",
                                  qtyError &&
                                    "border-destructive focus-visible:ring-destructive/30"
                                )}
                              />
                              {qtyError && (
                                <p className="mt-1 text-[12px] text-destructive">
                                  {qtyError}
                                </p>
                              )}
                            </TableCell>

                            <TableCell className="align-top">
                              <Input
                                type="number"
                                min={0}
                                value={it.number_of_return}
                                onChange={(e) =>
                                  updateItem(
                                    it.purchase_item_id,
                                    {
                                      number_of_return: Number(e.target.value),
                                    },
                                    retKey
                                  )
                                }
                                aria-invalid={!!retError}
                                className={cn(
                                  "h-8 text-right tabular-nums",
                                  retError &&
                                    "border-destructive focus-visible:ring-destructive/30"
                                )}
                              />
                              {retError && (
                                <p className="mt-1 text-[12px] text-destructive">
                                  {retError}
                                </p>
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>

            <DialogFooter className="border-t bg-muted/30 px-6 pt-4 pb-8">
              <Button
                variant="outline"
                onClick={() => close(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? "Saving…" : "Save Changes"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
