import { useState, useMemo, useCallback } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  AlertCircle,
  Link2,
  Package,
  Trash2,
  PlusCircle,
  ShoppingCart,
  Info,
} from "lucide-react"
import { toast } from "sonner"
import type { AxiosError } from "axios"

import {
  type Item,
  type ItemDetail,
  type CreatePORequest,
  type PaymentMethod,
  type PaymentTerms,
  type PoStatus,
  type Supplier,
  type PurchaseOrder,
} from "@/types/purchasing.type"

import { createPO } from "@/services/purchasing.service"
import { cn } from "@/lib/utils"
import { isDiscreteUnit, quantityError } from "@/lib/quantity"
import AttachPODialog from "../purchase_requests/AttachPODialog"
import ConvertToPOUnattachedCard from "../purchase_requests/ConvertToPOUnattachedCard"
import ConvertToPOAttachedCard from "../purchase_requests/ConvertToPOAttachedCard"

// ── Props ──
interface CreatePurchaseOrderFormProps {
  items: Item[]
  onSuccess?: (createdPOs: PurchaseOrder[]) => void
}

// ── Local types ──

interface SupplierWithPivot extends Supplier {
  pivot: {
    item_detail_id: string
    supplier_id: string
    price: string
    id: string
  }
}

interface RowState {
  key: string
  itemId: string
  detailId: string
  supplierId: string
  quantity: number
}

interface MergedLine {
  key: string
  itemName: string
  description: string
  quantity: number
  unitPrice: number
  total: number
}

interface SupplierGroup {
  supplier: Supplier
  items: MergedLine[]
  subtotal: number
}

const newRowKey = () =>
  `row-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

function toInputDate(value: string | Date | null | undefined): string {
  if (!value) return ""
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return adjusted.toISOString().split("T")[0]
}

// ── Component ──

export function CreatePOForm({
  items,
  onSuccess,
}: CreatePurchaseOrderFormProps) {
  const [rows, setRows] = useState<RowState[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [taxes, setTaxes] = useState<Record<string, number>>({})
  const [paymentMethods, setPaymentMethods] = useState<
    Record<string, PaymentMethod>
  >({})
  const [paymentTerms, setPaymentTerms] = useState<Record<string, PaymentTerms>>(
    {}
  )
  const [poNeededDates, setPoNeededDates] = useState<Record<string, string>>({})
  const [shippingCharges, setShippingCharges] = useState<
    Record<string, number>
  >({})
  const [poStatuses, setPoStatuses] = useState<Record<string, PoStatus>>({})
  const [attachedPos, setAttachedPos] = useState<Record<string, PurchaseOrder>>(
    {}
  )
  const [attachDialogSupplierId, setAttachDialogSupplierId] = useState<
    string | null
  >(null)

  // ── Indexes ─────────────────────────────────────────────────────

  const itemById = useMemo(() => {
    const m = new Map<string, Item>()
    for (const it of items) m.set(it.id, it)
    return m
  }, [items])

  const detailById = useMemo(() => {
    const m = new Map<string, ItemDetail>()
    for (const it of items) {
      for (const d of it.item_details ?? []) m.set(d.id, d)
    }
    return m
  }, [items])

  const allDetailsForItem = useCallback(
    (itemId: string): ItemDetail[] => {
      const item = itemById.get(itemId)
      if (!item) return []
      return item.item_details ?? []
    },
    [itemById]
  )

  const suppliersForDetail = useCallback(
    (detailId: string): { supplier: Supplier; price: number }[] => {
      const detail = detailById.get(detailId)
      if (!detail) return []
      return ((detail.suppliers ?? []) as SupplierWithPivot[])
        .filter((s) => !!s.pivot)
        .map((s) => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { pivot: _pivot, ...plain } = s
          return { supplier: plain as Supplier, price: Number(s.pivot.price) }
        })
        .sort((a, b) => a.price - b.price)
    },
    [detailById]
  )

  const getPrice = useCallback(
    (supplierId: string, detailId: string): number => {
      const detail = detailById.get(detailId)
      if (!detail) return 0
      const found = ((detail.suppliers ?? []) as SupplierWithPivot[]).find(
        (s) => s.pivot && s.id === supplierId
      )
      return found ? Number(found.pivot.price) : 0
    },
    [detailById]
  )

  /**
   * Detail ids already used by OTHER rows for a given item.
   * Used to hide combinations that are already picked.
   */
  const usedDetailIdsForItem = useCallback(
    (itemId: string, excludeRowKey: string): Set<string> => {
      const s = new Set<string>()
      for (const r of rows) {
        if (r.key === excludeRowKey) continue
        if (r.itemId === itemId && r.detailId) s.add(r.detailId)
      }
      return s
    },
    [rows]
  )

  // ── Row handlers ────────────────────────────────────────────────

  function addRow() {
    setRows((prev) => [
      ...prev,
      {
        key: newRowKey(),
        itemId: "",
        detailId: "",
        supplierId: "",
        quantity: 1,
      },
    ])
  }

  function removeRow(key: string) {
    setRows((prev) => prev.filter((r) => r.key !== key))
  }

  function updateRow(key: string, patch: Partial<RowState>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }

  /** Item change → reset detail + supplier. No auto-pick yet. */
  function handleItemChange(key: string, itemId: string) {
    updateRow(key, { itemId, detailId: "", supplierId: "" })
  }

  /** Description change → auto-pick cheapest supplier (or blank if none). */
  function handleDetailChange(key: string, detailId: string) {
    const sups = suppliersForDetail(detailId)
    updateRow(key, {
      detailId,
      supplierId: sups[0]?.supplier.id ?? "",
    })
  }

  function handleSupplierChange(key: string, supplierId: string) {
    updateRow(key, { supplierId })
  }

  function handleQuantityChange(key: string, raw: string) {
    if (raw === "") {
      updateRow(key, { quantity: 0 })
      return
    }
    const num = parseFloat(raw)
    if (Number.isNaN(num) || num < 0) {
      updateRow(key, { quantity: 0 })
    } else {
      updateRow(key, { quantity: num })
    }
  }

  // ── Derived: computed rows ──────────────────────────────────────

  const computedRows = useMemo(() => {
    return rows.map((row) => {
      const item = itemById.get(row.itemId)
      const detail = row.detailId ? detailById.get(row.detailId) : undefined
      const price =
        row.supplierId && row.detailId
          ? getPrice(row.supplierId, row.detailId)
          : 0
      const total = price * row.quantity

      const detailHasSuppliers = row.detailId
        ? suppliersForDetail(row.detailId).length > 0
        : false

      return {
        ...row,
        itemName: item?.name ?? "",
        unit: item?.unit ?? "",
        description: detail?.description ?? "",
        price,
        total,
        detailHasSuppliers,
      }
    })
  }, [rows, itemById, detailById, getPrice, suppliersForDetail])

  // ── Derived: supplier groups (one per PO) ───────────────────────

  const supplierGroups = useMemo(() => {
    const groups: Record<string, SupplierGroup> = {}

    for (const row of computedRows) {
      if (!row.supplierId || !row.detailId || row.quantity <= 0) continue
      if (row.price <= 0) continue

      if (!groups[row.supplierId]) {
        const supplier = suppliersForDetail(row.detailId).find(
          (s) => s.supplier.id === row.supplierId
        )?.supplier
        if (!supplier) continue
        groups[row.supplierId] = { supplier, items: [], subtotal: 0 }
      }

      const group = groups[row.supplierId]
      const lineKey = `${row.supplierId}:${row.detailId}`
      const existing = group.items.find((line) => line.key === lineKey)

      if (existing) {
        existing.quantity += row.quantity
        existing.total += row.total
      } else {
        group.items.push({
          key: lineKey,
          itemName: row.itemName,
          description: row.description,
          quantity: row.quantity,
          unitPrice: row.price,
          total: row.total,
        })
      }

      group.subtotal += row.total
    }

    return groups
  }, [computedRows, suppliersForDetail])

  // ── Per-supplier handlers ───────────────────────────────────────

  function handleStatusChange(supplierId: string, value: PoStatus) {
    setPoStatuses((prev) => ({ ...prev, [supplierId]: value }))
  }

  function handleNeededAtChange(supplierId: string, value: string) {
    setPoNeededDates((prev) => ({ ...prev, [supplierId]: value }))
  }

  function handleTaxChange(supplierId: string, value: string) {
    const num = parseFloat(value)
    if (isNaN(num) || num < 0) {
      setTaxes((prev) => ({ ...prev, [supplierId]: 0 }))
    } else if (num > 100) {
      setTaxes((prev) => ({ ...prev, [supplierId]: 100 }))
    } else {
      setTaxes((prev) => ({ ...prev, [supplierId]: num }))
    }
  }

  function handleShippingChargeChange(supplierId: string, value: string) {
    const num = parseFloat(value)
    setShippingCharges((prev) => ({
      ...prev,
      [supplierId]: isNaN(num) || num < 0 ? 0 : num,
    }))
  }

  function handlePaymentMethodChange(
    supplierId: string,
    value: PaymentMethod
  ) {
    setPaymentMethods((prev) => ({ ...prev, [supplierId]: value }))
  }

  function handlePaymentTermsChange(supplierId: string, value: PaymentTerms) {
    setPaymentTerms((prev) => ({ ...prev, [supplierId]: value }))

    // Pay-on-purchase orders are settled in cash, so drop any cheque method.
    if (value === "on_purchase") {
      setPaymentMethods((prev) => ({ ...prev, [supplierId]: "cash" }))
    }
  }

  // ── Attach / detach ─────────────────────────────────────────────

  function openAttachDialog(supplierId: string) {
    setAttachDialogSupplierId(supplierId)
  }

  function handleAttach(supplierId: string, po: PurchaseOrder) {
    setAttachedPos((prev) => ({ ...prev, [supplierId]: po }))

    if (po.status === "draft" || po.status === "pending") {
      setPoStatuses((prev) => ({ ...prev, [supplierId]: po.status as PoStatus }))
    }

    const poTax = Number(
      (po as unknown as { tax_percentage?: number | string }).tax_percentage ??
        0
    )
    setTaxes((prev) => ({ ...prev, [supplierId]: poTax }))

    const poPayment = po.payment_method
    if (poPayment === "cash" || poPayment === "cheque") {
      setPaymentMethods((prev) => ({ ...prev, [supplierId]: poPayment }))
    }

    const poTerms = po.payment_terms
    if (poTerms === "on_purchase" || poTerms === "net_15") {
      setPaymentTerms((prev) => ({ ...prev, [supplierId]: poTerms }))
    }

    const poShipping = Number(po.shipping_charge ?? 0)
    setShippingCharges((prev) => ({ ...prev, [supplierId]: poShipping }))

    const poNeeded = po.needed_at
    if (poNeeded) {
      setPoNeededDates((prev) => ({
        ...prev,
        [supplierId]: toInputDate(poNeeded),
      }))
    }

    setAttachDialogSupplierId(null)
  }

  function detachPo(supplierId: string) {
    setAttachedPos((prev) => {
      const next = { ...prev }
      delete next[supplierId]
      return next
    })
  }

  // ── Payload ─────────────────────────────────────────────────────

  const buildPayload = useCallback((): CreatePORequest => {
    const purchase_orders: CreatePORequest["purchase_orders"] = []

    for (const [supplierId, group] of Object.entries(supplierGroups)) {
      const attached = attachedPos[supplierId]

      purchase_orders.push({
        id: attached?.id ?? null,
        supplier_id: supplierId,
        status: poStatuses[supplierId] ?? "pending",
        payment_method: paymentMethods[supplierId] ?? "cash",
        payment_terms: paymentTerms[supplierId] ?? "on_purchase",
        needed_at: poNeededDates[supplierId] || null,
        shipping_charge: shippingCharges[supplierId] ?? 0,
        tax_percentage: taxes[supplierId] ?? 0,
        purchase_items: group.items.map((line) => ({
          item_detail_id: line.key.split(":")[1],
          quantity: line.quantity,
          unit_price: line.unitPrice,
          total: line.total,
        })),
      })
    }

    return { purchase_orders }
  }, [
    supplierGroups,
    attachedPos,
    poStatuses,
    paymentMethods,
    paymentTerms,
    poNeededDates,
    shippingCharges,
    taxes,
  ])

  // ── Counts ──────────────────────────────────────────────────────

  const lineCount = computedRows.filter(
    (r) => r.detailId && r.supplierId && r.quantity > 0
  ).length

  const newPoCount = Object.keys(supplierGroups).filter(
    (id) => !attachedPos[id]
  ).length
  const attachedPoCount = Object.keys(supplierGroups).filter(
    (id) => !!attachedPos[id]
  ).length
  const poCount = newPoCount + attachedPoCount

  const canSubmit = poCount > 0 && !isSubmitting

  // ── Submit ──────────────────────────────────────────────────────

  async function handleSubmit() {
    if (!canSubmit) return
    setIsSubmitting(true)

    try {
      const payload = buildPayload()

      if (payload.purchase_orders.some((po) => !po.needed_at)) {
        toast.error("Set a Needed At date for every purchase order.")
        return
      }

      if (computedRows.some((row) => quantityError(row.unit, row.quantity))) {
        toast.error("Some quantities must be whole numbers for their unit.")
        return
      }

      const response = await createPO(payload)

      setRows([])
      setAttachedPos({})
      setTaxes({})
      setPaymentMethods({})
      setPaymentTerms({})
      setPoNeededDates({})
      setShippingCharges({})
      setPoStatuses({})

      toast.success(response?.message)

      const createdPOs = (response as unknown as { data?: PurchaseOrder[] })
        ?.data
      if (onSuccess && Array.isArray(createdPOs)) {
        onSuccess(createdPOs)
      }
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response && axiosError.response.status >= 400) {
        toast.error((axiosError.response.data as { message?: string }).message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // ── Render ──────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* ─── Info ─── */}
      <div className="rounded-md border bg-muted/30 p-4">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 text-muted-foreground" />
          <div>
            <p className="font-medium text-foreground">
              Pick an item, then a description — the cheapest supplier for that
              description is auto-selected.
            </p>
            <p className="text-sm text-muted-foreground">
              Rows group by supplier into one PO each. Attach any group to an
              existing draft PO instead of creating a new one.
            </p>
          </div>
        </div>
      </div>

      {/* ─── Items table ─── */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Package className="h-4 w-4 text-primary" />
              Items
              {lineCount > 0 && (
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  ({lineCount} {lineCount === 1 ? "line" : "lines"})
                </span>
              )}
            </CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addRow}
              disabled={items.length === 0}
              className="gap-1"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Add Item
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <div className="flex items-start gap-3 rounded-md border border-yellow-300 bg-yellow-50/60 p-4 text-sm dark:border-yellow-900 dark:bg-yellow-950/20">
              <AlertCircle className="mt-0.5 h-4 w-4 text-yellow-700 dark:text-yellow-400" />
              <span className="text-yellow-800 dark:text-yellow-300">
                No items in the catalog.
              </span>
            </div>
          ) : computedRows.length === 0 ? (
            <div className="flex items-start gap-3 rounded-md border bg-muted/30 p-4 text-sm">
              <Info className="mt-0.5 h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">
                No items yet. Click <strong>Add Item</strong> to start.
              </span>
            </div>
          ) : (
            <div className="w-full overflow-x-auto rounded-md border">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="min-w-40">Item</TableHead>
                    <TableHead className="min-w-64">Description</TableHead>
                    <TableHead className="min-w-44">Supplier</TableHead>
                    <TableHead className="text-center">Qty</TableHead>
                    <TableHead className="text-center">Unit</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {computedRows.map((row) => {
                    const usedDetails = usedDetailIdsForItem(
                      row.itemId,
                      row.key
                    )

                    // Whole-number units cannot take a fractional quantity.
                    const qtyError = quantityError(row.unit, row.quantity)

                    // Item dropdown: hide items where every detail is taken
                    // by another row. Always keep the row's current item.
                    const itemOptions = items.filter((it) => {
                      if (it.id === row.itemId) return true
                      const details = allDetailsForItem(it.id)
                      if (details.length === 0) return false
                      return details.some((d) => !usedDetails.has(d.id))
                    })

                    // Description dropdown: hide details used by other rows.
                    // Always keep the row's current detail.
                    const detailOptions = allDetailsForItem(row.itemId).filter(
                      (d) => !usedDetails.has(d.id) || d.id === row.detailId
                    )

                    const supplierOptions = row.detailId
                      ? suppliersForDetail(row.detailId)
                      : []
                    const hasDetailNoSupplier =
                      !!row.detailId && !row.detailHasSuppliers

                    return (
                      <TableRow
                        key={row.key}
                        className={
                          hasDetailNoSupplier
                            ? "bg-red-50/60 dark:bg-red-950/20"
                            : undefined
                        }
                      >
                        <TableCell>
                          <Select
                            value={row.itemId}
                            onValueChange={(val) =>
                              handleItemChange(row.key, val ?? "")
                            }
                          >
                            <SelectTrigger className="w-full min-w-40">
                              <span className="truncate">
                                {row.itemName || "Select item"}
                              </span>
                            </SelectTrigger>
                            <SelectContent>
                              {itemOptions.map((it) => (
                                <SelectItem key={it.id} value={it.id}>
                                  {it.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>

                        <TableCell>
                          {detailOptions.length > 0 ? (
                            <Select
                              value={row.detailId}
                              onValueChange={(val) =>
                                handleDetailChange(row.key, val ?? "")
                              }
                            >
                              <SelectTrigger className="w-full min-w-64">
                                <span className="truncate">
                                  {row.description || "Select description"}
                                </span>
                              </SelectTrigger>
                              <SelectContent>
                                {detailOptions.map((d) => (
                                  <SelectItem key={d.id} value={d.id}>
                                    <span className="truncate">
                                      {d.description}
                                    </span>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              {row.itemId
                                ? "No descriptions available"
                                : "Select an item first"}
                            </span>
                          )}
                        </TableCell>

                        <TableCell>
                          {hasDetailNoSupplier ? (
                            <div className="flex items-center gap-1 text-sm font-medium text-red-600 dark:text-red-400">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                              No supplier for this item
                            </div>
                          ) : supplierOptions.length > 0 ? (
                            <Select
                              value={row.supplierId}
                              onValueChange={(val) =>
                                handleSupplierChange(row.key, val ?? "")
                              }
                            >
                              <SelectTrigger className="w-full min-w-44">
                                <span className="truncate">
                                  {supplierOptions.find(
                                    (s) => s.supplier.id === row.supplierId
                                  )?.supplier.name ?? "Select supplier"}
                                </span>
                              </SelectTrigger>
                              <SelectContent>
                                {supplierOptions.map((s) => (
                                  <SelectItem
                                    key={s.supplier.id}
                                    value={s.supplier.id}
                                  >
                                    {s.supplier.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              {row.detailId
                                ? "No suppliers"
                                : "Select description first"}
                            </span>
                          )}
                        </TableCell>

                        <TableCell className="text-center align-middle">
                          <div className="flex flex-col items-center">
                            <Input
                              type="number"
                              min={0.01}
                              step={isDiscreteUnit(row.unit) ? "1" : "0.01"}
                              inputMode={
                                isDiscreteUnit(row.unit) ? "numeric" : "decimal"
                              }
                              value={row.quantity === 0 ? "" : row.quantity}
                              onChange={(e) =>
                                handleQuantityChange(row.key, e.target.value)
                              }
                              title={qtyError ?? undefined}
                              aria-invalid={qtyError ? true : undefined}
                              className={cn(
                                "mx-auto h-8 w-20 text-center",
                                qtyError &&
                                  "border-red-500 focus-visible:ring-red-500"
                              )}
                            />
                            {/* Height is always reserved so an error never
                                shifts the row. */}
                            <span
                              className={cn(
                                "w-20 text-[10px] leading-[0.875rem]",
                                qtyError
                                  ? "text-red-500"
                                  : "invisible"
                              )}
                            >
                              Whole number
                            </span>
                          </div>
                        </TableCell>

                        <TableCell className="text-center">
                          <span className="text-sm text-muted-foreground">
                            {row.unit || "—"}
                          </span>
                        </TableCell>

                        <TableCell className="text-right">
                          {row.price > 0 ? (
                            `₱${row.price.toFixed(2)}`
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>

                        <TableCell className="text-right font-medium">
                          {row.total > 0 ? `₱${row.total.toFixed(2)}` : "—"}
                        </TableCell>

                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeRow(row.key)}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-red-500"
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
        </CardContent>
      </Card>

      {/* ─── NEW PURCHASE ORDERS ─── */}
      {newPoCount > 0 && (
        <>
          <Separator />
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
              <ShoppingCart className="h-5 w-5 text-primary" />
              New Purchase Orders
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({newPoCount} PO{newPoCount > 1 ? "s" : ""} to be created)
              </span>
            </h3>

            <div className="space-y-4">
              {Object.entries(supplierGroups)
                .filter(([supplierId]) => !attachedPos[supplierId])
                .map(([supplierId, group]) => (
                  <ConvertToPOUnattachedCard
                    key={supplierId}
                    supplierId={supplierId}
                    group={group}
                    status={poStatuses[supplierId] ?? "pending"}
                    neededAt={poNeededDates[supplierId] ?? ""}
                    taxPercentage={taxes[supplierId] ?? 0}
                    shippingCharge={shippingCharges[supplierId] ?? 0}
                    paymentMethod={paymentMethods[supplierId] ?? "cash"}
                    paymentTerms={paymentTerms[supplierId] ?? "on_purchase"}
                    onStatusChange={(value) =>
                      handleStatusChange(supplierId, value)
                    }
                    onNeededAtChange={(value) =>
                      handleNeededAtChange(supplierId, value)
                    }
                    onTaxChange={(value) => handleTaxChange(supplierId, value)}
                    onShippingChargeChange={(value) =>
                      handleShippingChargeChange(supplierId, value)
                    }
                    onPaymentMethodChange={(value) =>
                      handlePaymentMethodChange(supplierId, value)
                    }
                    onPaymentTermsChange={(value) =>
                      handlePaymentTermsChange(supplierId, value)
                    }
                    onAttach={() => openAttachDialog(supplierId)}
                  />
                ))}
            </div>
          </div>
        </>
      )}

      {/* ─── PURCHASE ORDERS TO ATTACH ─── */}
      {attachedPoCount > 0 && (
        <>
          <Separator />
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
              <Link2 className="h-5 w-5 text-blue-500" />
              Purchase Orders to Attach
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({attachedPoCount} PO{attachedPoCount > 1 ? "s" : ""} will be
                updated)
              </span>
            </h3>

            <div className="space-y-4">
              {Object.entries(supplierGroups)
                .filter(([supplierId]) => !!attachedPos[supplierId])
                .map(([supplierId, group]) => {
                  const attachedPo = attachedPos[supplierId]
                  if (!attachedPo) return null

                  return (
                    <ConvertToPOAttachedCard
                      key={supplierId}
                      supplierId={supplierId}
                      group={group}
                      attachedPo={attachedPo}
                      neededAt={poNeededDates[supplierId] ?? ""}
                      paymentMethod={paymentMethods[supplierId] ?? "cash"}
                      paymentTerms={paymentTerms[supplierId] ?? "on_purchase"}
                      shippingCharge={shippingCharges[supplierId] ?? 0}
                      taxPercentage={taxes[supplierId] ?? 0}
                      onDetach={() => detachPo(supplierId)}
                    />
                  )
                })}
            </div>
          </div>
        </>
      )}

      {/* ─── Attach to PO Dialog ─── */}
      <AttachPODialog
        supplier_id={attachDialogSupplierId}
        open={attachDialogSupplierId !== null}
        onOpenChange={(open) => {
          if (!open) setAttachDialogSupplierId(null)
        }}
        onAttach={(po) => {
          if (attachDialogSupplierId) {
            handleAttach(attachDialogSupplierId, po)
          }
        }}
      />

      {/* ─── Submit ─── */}
      <div className="flex justify-end gap-2 border-t pt-4">
        <Button
          className="w-80 cursor-pointer p-5"
          onClick={handleSubmit}
          disabled={!canSubmit}
        >
          {isSubmitting
            ? "Submitting…"
            : newPoCount > 0 && attachedPoCount > 0
              ? `Submit (${newPoCount} new, ${attachedPoCount} attached)`
              : attachedPoCount > 0
                ? `Submit (${attachedPoCount} attached)`
                : poCount > 1
                  ? `Create ${poCount} Purchase Orders`
                  : "Create Purchase Order"}
        </Button>
      </div>
    </div>
  )
}

export default CreatePOForm
