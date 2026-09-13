import { useState } from "react"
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
import {
  Trash2,
  RotateCcw,
  Package,
  Truck,
  Upload,
  FileCheck2,
  AlertCircle,
} from "lucide-react"
import type {
  PurchaseOrder,
  CreateDeliveryRequest,
} from "@/types/purchasing.type"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { createDelivery } from "@/services/purchasing.service"
import { cn } from "@/lib/utils"
import { data } from "react-router-dom"

interface Props {
  purchaseOrder: PurchaseOrder
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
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
    proof_of_delivery: undefined as unknown as File,
    delivery_items: (po.purchase_items ?? []).map((pi) => ({
      item_detail_id: pi.item_detail_id,
      quantity: Number(pi.quantity),
      number_of_return: 0,
      reason: null,
    })),
  }
}

export function CreateDeliveryForm({ purchaseOrder, open, setOpen }: Props) {
  const [payload, setPayload] = useState<CreateDeliveryRequest>(() =>
    buildInitial(purchaseOrder)
  )
  const [removedIds, setRemovedIds] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState<CreateDeliveryRequest | null>(null)

  const info = (id: string) => {
    const pi = purchaseOrder.purchase_items?.find(
      (p) => p.item_detail_id === id
    )
    return {
      name: pi?.item_detail?.item?.name ?? "—",
      description: pi?.item_detail?.description ?? "—",
      unit: pi?.item_detail?.item?.unit ?? "",
      ordered: Number(pi?.quantity ?? 0),
    }
  }

  const close = (v: boolean) => {
    setOpen(v)
    if (!v) {
      setPayload(buildInitial(purchaseOrder))
      setRemovedIds([])
    }
  }

  const updateItem = (
    id: string,
    patch: Partial<CreateDeliveryRequest["delivery_items"][number]>
  ) =>
    setPayload((p) => ({
      ...p,
      delivery_items: p.delivery_items.map((it) =>
        it.item_detail_id === id ? { ...it, ...patch } : it
      ),
    }))

  const remove = (id: string) => {
    setPayload((p) => ({
      ...p,
      delivery_items: p.delivery_items.filter((it) => it.item_detail_id !== id),
    }))
    setRemovedIds((p) => [...p, id])
  }

  const restore = (id: string) => {
    setPayload((p) => ({
      ...p,
      delivery_items: [
        ...p.delivery_items,
        {
          item_detail_id: id,
          quantity: info(id).ordered,
          number_of_return: 0,
          reason: null,
        },
      ],
    }))
    setRemovedIds((p) => p.filter((x) => x !== id))
  }

  async function submit() {
    if (!payload.delivery_person.trim())
      return toast.error("Delivery person is required")
    if (!payload.delivered_at) return toast.error("Delivered date is required")
    if (!payload.proof_of_delivery)
      return toast.error("Proof of delivery is required")
    if (!payload.delivery_items.length)
      return toast.error("Add at least one item")

    console.log(payload)

    for (const it of payload.delivery_items) {
      const i = info(it.item_detail_id)
      if (it.quantity <= 0)
        return toast.error(`Quantity for "${i.name}" must be > 0`)
      if (it.quantity > i.ordered)
        return toast.error(
          `Quantity for "${i.name}" cannot exceed ${i.ordered}`
        )
      if (it.number_of_return > it.quantity)
        return toast.error(`Returns for "${i.name}" exceed delivered`)
      if (it.number_of_return > 0 && !it.reason?.trim())
        return toast.error(`Reason required for "${i.name}"`)
    }

    setSubmitting(true)
    try {
      const res = await createDelivery(payload)
      setCreated({
        ...payload,
        delivery_items: payload.delivery_items.map((x) => ({ ...x })),
      })
      toast.success(res?.message ?? "Delivery created.")
      setOpen(false)
    } catch (e) {
      const err = e as AxiosError<{ message: string }>
      if (err.response?.status && err.response.status >= 400)
        toast.error(err.response.data?.message ?? "Failed")
    } finally {
      setSubmitting(false)
    }
  }

  const totalQty =
    created?.delivery_items.reduce((s, x) => s + x.quantity, 0) ?? 0
  const totalRet =
    created?.delivery_items.reduce((s, x) => s + x.number_of_return, 0) ?? 0
  const supplier = purchaseOrder.supplier

  return (
    <div className="space-y-6">
      <Dialog open={open} onOpenChange={close}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-5xl">
          <DialogHeader className="border-b px-6 py-5">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Truck className="h-5 w-5 text-primary" /> Create Delivery
            </DialogTitle>
            <DialogDescription className="sr-only">
              Create a delivery for {purchaseOrder.po_number}
            </DialogDescription>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <Badge variant="outline" className="font-mono">
                {purchaseOrder.po_number}
              </Badge>

              {supplier ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {supplier.name}
                  </span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "gap-1 capitalize",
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
                <span className="text-xs text-muted-foreground">
                  No supplier
                </span>
              )}
            </div>
          </DialogHeader>

          <div className="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-5">
            {/* Delivery info */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="dp">
                  Delivery Person <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="dp"
                  value={payload.delivery_person}
                  onChange={(e) =>
                    setPayload((p) => ({
                      ...p,
                      delivery_person: e.target.value,
                    }))
                  }
                  placeholder="Name of the person who delivered"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="da">
                  Delivered At <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="da"
                  type="datetime-local"
                  value={payload.delivered_at}
                  onChange={(e) =>
                    setPayload((p) => ({ ...p, delivered_at: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>
                  Proof of Delivery <span className="text-red-500">*</span>
                </Label>
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="cursor-pointer"
                    onClick={() => document.getElementById("proof")?.click()}
                  >
                    <Upload className="mr-2 h-4 w-4" /> Choose file
                  </Button>
                  <Input
                    id="proof"
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) =>
                      setPayload((p) => ({
                        ...p,
                        proof_of_delivery: e.target.files?.[0] as File,
                      }))
                    }
                  />
                  {payload.proof_of_delivery ? (
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <FileCheck2 className="h-4 w-4 text-green-500" />
                      {payload.proof_of_delivery.name}
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      No file selected
                    </span>
                  )}
                </div>
              </div>
            </div>

            <Separator />

            {/* Active items */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" />
                <h3 className="font-semibold">Delivery Items</h3>
                <Badge variant="outline">
                  {payload.delivery_items.length} item(s)
                </Badge>
              </div>
              <div className="overflow-x-auto rounded-md border">
                <Table className={BORDERED}>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[180px]">Item</TableHead>
                      <TableHead className="w-[280px]">Description</TableHead>
                      <TableHead className="w-[80px] text-center">
                        Ordered
                      </TableHead>
                      <TableHead className="w-[110px]">Delivered</TableHead>
                      <TableHead className="w-[110px]">Returns</TableHead>
                      <TableHead className="w-[200px]">Reason</TableHead>
                      <TableHead className="w-[60px]" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payload.delivery_items.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="h-24 text-center text-sm text-muted-foreground"
                        >
                          No items in this delivery.
                        </TableCell>
                      </TableRow>
                    ) : (
                      payload.delivery_items.map((it) => {
                        const i = info(it.item_detail_id)
                        const needs = it.number_of_return > 0
                        return (
                          <TableRow
                            key={it.item_detail_id}
                            className="hover:bg-transparent"
                          >
                            <TableCell className="align-top font-medium">
                              {i.name}
                              <div className="text-xs text-muted-foreground">
                                {i.unit}
                              </div>
                            </TableCell>
                            <TableCell className="align-top text-sm break-words whitespace-normal">
                              {i.description}
                            </TableCell>
                            <TableCell className="text-center align-top tabular-nums">
                              {i.ordered}
                            </TableCell>
                            <TableCell className="align-top">
                              <Input
                                type="number"
                                min={1}
                                max={i.ordered}
                                value={it.quantity}
                                onChange={(e) =>
                                  updateItem(it.item_detail_id, {
                                    quantity: Number(e.target.value),
                                  })
                                }
                                className="h-8 w-20"
                              />
                            </TableCell>
                            <TableCell className="align-top">
                              <Input
                                type="number"
                                min={0}
                                max={it.quantity}
                                value={it.number_of_return}
                                onChange={(e) =>
                                  updateItem(it.item_detail_id, {
                                    number_of_return: Number(e.target.value),
                                  })
                                }
                                className="h-8 w-20"
                              />
                            </TableCell>
                            <TableCell className="align-top">
                              <Input
                                value={it.reason ?? ""}
                                disabled={!needs}
                                placeholder={needs ? "Required" : "No returns"}
                                onChange={(e) =>
                                  updateItem(it.item_detail_id, {
                                    reason: e.target.value,
                                  })
                                }
                                className={cn(
                                  "h-8",
                                  needs &&
                                    !it.reason?.trim() &&
                                    "border-red-400"
                                )}
                              />
                            </TableCell>
                            <TableCell className="text-center align-top">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-muted-foreground hover:text-red-500"
                                onClick={() => remove(it.item_detail_id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Removed */}
            {removedIds.length > 0 && (
              <>
                <Separator />
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold text-muted-foreground">
                      Removed Items
                    </h3>
                    <Badge variant="outline" className="text-muted-foreground">
                      {removedIds.length}
                    </Badge>
                  </div>
                  <div className="overflow-x-auto rounded-md border">
                    <Table className={BORDERED}>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="w-[180px]">Item</TableHead>
                          <TableHead className="w-[280px]">
                            Description
                          </TableHead>
                          <TableHead className="w-[80px] text-center">
                            Ordered
                          </TableHead>
                          <TableHead className="w-[120px] text-right">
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
                              <TableCell className="align-top font-medium">
                                {i.name}
                              </TableCell>
                              <TableCell className="align-top text-sm break-words whitespace-normal">
                                {i.description}
                              </TableCell>
                              <TableCell className="text-center align-top tabular-nums">
                                {i.ordered}
                              </TableCell>
                              <TableCell className="text-right align-top">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 gap-1.5 text-muted-foreground hover:text-green-600"
                                  onClick={() => restore(id)}
                                >
                                  <RotateCcw className="h-4 w-4" /> Add back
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

          <DialogFooter className="border-t bg-muted/30 px-6 pb-6">
            <Button
              variant="outline"
              className="cursor-pointer"
              onClick={() => close(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              className="cursor-pointer"
              onClick={submit}
              disabled={submitting || payload.delivery_items.length === 0}
            >
              {submitting ? "Creating…" : "Add Delivery"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Summary */}
      {created && (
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
              <div className="flex items-center gap-2 text-sm">
                <Badge variant="secondary">{totalQty} delivered</Badge>
                {totalRet > 0 && (
                  <Badge variant="destructive">{totalRet} returned</Badge>
                )}
              </div>
            </div>

            <div className="overflow-x-auto rounded-md border">
              <Table className={BORDERED}>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[180px]">Item</TableHead>
                    <TableHead className="w-[280px]">Description</TableHead>
                    <TableHead className="w-[80px] text-right">Qty</TableHead>
                    <TableHead className="w-[100px] text-right">
                      Returns
                    </TableHead>
                    <TableHead className="w-[200px]">Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {created.delivery_items.map((it, j) => {
                    const i = info(it.item_detail_id)
                    return (
                      <TableRow key={j} className="hover:bg-transparent">
                        <TableCell className="align-top font-medium">
                          {i.name}
                        </TableCell>
                        <TableCell className="align-top text-sm break-words whitespace-normal">
                          {i.description}
                        </TableCell>
                        <TableCell className="text-right align-top tabular-nums">
                          {it.quantity}
                        </TableCell>
                        <TableCell className="text-right align-top tabular-nums">
                          {it.number_of_return}
                        </TableCell>
                        <TableCell className="align-top text-sm break-words whitespace-normal">
                          {it.reason || "—"}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            <div className="text-xs text-muted-foreground">
              Proof: {created.proof_of_delivery.name}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default CreateDeliveryForm
