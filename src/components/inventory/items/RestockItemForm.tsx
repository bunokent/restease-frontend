import { useState, useMemo, useCallback, useEffect } from "react"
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
import { Checkbox } from "@/components/ui/checkbox"
import { AlertCircle, Link2, Package, ShoppingCart, Info } from "lucide-react"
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
import AttachPODialog from "../../purchasing/purchase_requests/AttachPODialog"
import ConvertToPOUnattachedCard from "../../purchasing/purchase_requests/ConvertToPOUnattachedCard"
import ConvertToPOAttachedCard from "../../purchasing/purchase_requests/ConvertToPOAttachedCard"

// ── Props ──
interface RestockItemFormProps {
  items: Item[]
  onSuccess?: (createdPOs: PurchaseOrder[]) => void
  title?: string
  info?: string
  emptyMessage?: string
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
  included: boolean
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

/**
 * Pre-populate rows: one row per (item, item_detail) pair.
 * Cheapest supplier is auto-selected (same rule as the manual form).
 * Default quantity is seeded from the detail's ROP; falls back to 1
 * when ROP is missing or zero.
 * Rows with no available supplier are auto-excluded.
 */
function buildInitialRows(items: Item[]): RowState[] {
  const rows: RowState[] = []
  for (const item of items) {
    for (const detail of item.item_details ?? []) {
      const sups = ((detail.suppliers ?? []) as SupplierWithPivot[])
        .filter((s) => !!s.pivot)
        .sort((a, b) => Number(a.pivot.price) - Number(b.pivot.price))

      const ropValue =
        Number(
          (detail as unknown as { rop?: number | string | null }).rop ?? 0
        ) || 0
      const initialQuantity = ropValue > 0 ? ropValue : 1

      rows.push({
        key: newRowKey(),
        itemId: item.id,
        detailId: detail.id,
        supplierId: sups[0]?.id ?? "",
        quantity: initialQuantity,
        // Auto-exclude when the detail has no suppliers to order from.
        included: sups.length > 0,
      })
    }
  }
  return rows
}

// ── Sticky column geometry ──────────────────────────────────────
const COL_INCLUDE_W = 72 // first column (Include checkbox)
const COL_ITEM_W = 192 // w-48
const COL_DESC_W = 288 // w-72
const COL_SUP_W = 224 // w-56

const STICKY_LEFT_ITEM = COL_INCLUDE_W
const STICKY_LEFT_DESC = COL_INCLUDE_W + COL_ITEM_W
const STICKY_LEFT_SUP = COL_INCLUDE_W + COL_ITEM_W + COL_DESC_W

// ── Shared row backgrounds ──────────────────────────────────────
// SOLID colors (no alpha) so scrolled content never bleeds through
// the sticky cells.
//   Light: red-900 @ ~10% over white  → #f2e8e8
//   Dark:  red-900 @ ~15% over dark   → #1c0f0f
const ROW_BG_ERROR = "bg-[#f2e8e8] dark:bg-[#1c0f0f]"
const ROW_BG_NORMAL = "bg-card"

// ── Component ──

export function RestockItemForm({
  items,
  onSuccess,
  title = "Low Stock Items",
  info = "Low-stock items are pre-selected. The cheapest supplier for each description is auto-selected.",
  emptyMessage = "No low-stock items to reorder.",
}: RestockItemFormProps) {
  const [rows, setRows] = useState<RowState[]>(() => buildInitialRows(items))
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

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRows(buildInitialRows(items))
    setAttachedPos({})
    setTaxes({})
    setPaymentMethods({})
    setPaymentTerms({})
    setPoNeededDates({})
    setShippingCharges({})
    setPoStatuses({})
  }, [items])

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

  // ── Row handlers ────────────────────────────────────────────────

  function updateRow(key: string, patch: Partial<RowState>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }

  function handleIncludeChange(key: string, included: boolean) {
    updateRow(key, { included })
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

      const detailStockRop = detail as unknown as
        | { stock?: number | string | null; rop?: number | string | null }
        | undefined
      const stock = Number(detailStockRop?.stock ?? 0) || 0
      const rop = Number(detailStockRop?.rop ?? 0) || 0

      return {
        ...row,
        itemName: item?.name ?? "",
        unit: item?.unit ?? "",
        description: detail?.description ?? "",
        stock,
        rop,
        price,
        total,
        detailHasSuppliers,
      }
    })
  }, [rows, itemById, detailById, getPrice, suppliersForDetail])

  // Display-only sorted view: by item name, then description.
  // Everything else (line counts, supplier grouping, payload) still
  // uses the unsorted `computedRows`.
  const sortedComputedRows = useMemo(
    () =>
      [...computedRows].sort((a, b) => {
        const byName = (a.itemName ?? "").localeCompare(b.itemName ?? "")
        if (byName !== 0) return byName
        return (a.description ?? "").localeCompare(b.description ?? "")
      }),
    [computedRows]
  )

  // ── Derived: supplier groups ────────────────────────────────────

  const supplierGroups = useMemo(() => {
    const groups: Record<string, SupplierGroup> = {}

    for (const row of computedRows) {
      if (!row.included) continue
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

    setShippingCharges((prev) => ({
      ...prev,
      [supplierId]: Number(po.shipping_charge ?? 0),
    }))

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
    (r) => r.included && r.detailId && r.supplierId && r.quantity > 0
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

      if (
        sortedComputedRows.some((row) => quantityError(row.unit, row.quantity))
      ) {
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
            <p className="font-medium text-foreground">{info}</p>
            <p className="text-sm text-muted-foreground">
              Only the supplier and quantity can be edited. Rows group by
              supplier into one PO each. Attach any group to an existing draft
              PO instead of creating a new one.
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
              {title}
              {lineCount > 0 && (
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  ({lineCount} {lineCount === 1 ? "line" : "lines"})
                </span>
              )}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <div className="flex items-start gap-3 rounded-md border border-yellow-300 bg-yellow-50/60 p-4 text-sm dark:border-yellow-900 dark:bg-yellow-950/20">
              <AlertCircle className="mt-0.5 h-4 w-4 text-yellow-700 dark:text-yellow-400" />
              <span className="text-yellow-800 dark:text-yellow-300">
                {emptyMessage}
              </span>
            </div>
          ) : computedRows.length === 0 ? (
            <div className="flex items-start gap-3 rounded-md border bg-muted/30 p-4 text-sm">
              <Info className="mt-0.5 h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">
                No item details to reorder.
              </span>
            </div>
          ) : (
            <div className="relative w-full overflow-x-auto rounded-md border bg-card">
              <Table className="min-w-[1472px] bg-card">
                <TableHeader className="bg-muted">
                  <TableRow>
                    <TableHead
                      style={{ width: COL_INCLUDE_W, minWidth: COL_INCLUDE_W }}
                      className="sticky left-0 z-30 bg-muted text-center"
                    >
                      Include
                    </TableHead>
                    <TableHead
                      style={{ width: COL_ITEM_W, minWidth: COL_ITEM_W }}
                      className="sticky z-30 bg-muted"
                    >
                      Item
                    </TableHead>
                    <TableHead
                      style={{ width: COL_DESC_W, minWidth: COL_DESC_W }}
                      className="sticky z-30 bg-muted"
                    >
                      Description
                    </TableHead>
                    <TableHead
                      style={{ width: COL_SUP_W, minWidth: COL_SUP_W }}
                      className="sticky z-30 bg-muted shadow-[2px_0_6px_-2px_rgba(0,0,0,0.15)]"
                    >
                      Supplier
                    </TableHead>
                    <TableHead style={{ minWidth: 96 }} className="text-center">
                      Stock
                    </TableHead>
                    <TableHead style={{ minWidth: 96 }} className="text-center">
                      ROP
                    </TableHead>
                    <TableHead style={{ minWidth: 96 }} className="text-center">
                      Qty
                    </TableHead>
                    <TableHead style={{ minWidth: 96 }} className="text-center">
                      Unit
                    </TableHead>
                    <TableHead style={{ minWidth: 112 }} className="text-right">
                      Unit Price
                    </TableHead>
                    <TableHead style={{ minWidth: 112 }} className="text-right">
                      Subtotal
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedComputedRows.map((row) => {
                    const supplierOptions = row.detailId
                      ? suppliersForDetail(row.detailId)
                      : []
                    const hasDetailNoSupplier =
                      !!row.detailId && !row.detailHasSuppliers

                    const isAtOrBelowRop = row.stock <= row.rop

                    // Whole-number units cannot take a fractional quantity.
                    const qtyError = quantityError(row.unit, row.quantity)

                    // Same solid class applied to the row AND every sticky
                    // cell, so the frozen columns render the identical tint.
                    const rowBg = hasDetailNoSupplier
                      ? ROW_BG_ERROR
                      : ROW_BG_NORMAL

                    return (
                      <TableRow
                        key={row.key}
                        className={`${rowBg} ${
                          row.included ? "" : "opacity-50"
                        }`}
                      >
                        {/* Include — sticky, first column */}
                        <TableCell
                          style={{
                            width: COL_INCLUDE_W,
                            minWidth: COL_INCLUDE_W,
                            left: 0,
                          }}
                          className={`sticky z-20 text-center align-middle ${rowBg}`}
                        >
                          <div className="flex items-center justify-center">
                            <Checkbox
                              checked={row.included}
                              disabled={hasDetailNoSupplier}
                              onCheckedChange={(checked) =>
                                handleIncludeChange(row.key, checked === true)
                              }
                              aria-label={`Include ${row.itemName}`}
                            />
                          </div>
                        </TableCell>

                        {/* Item — sticky */}
                        <TableCell
                          style={{
                            width: COL_ITEM_W,
                            minWidth: COL_ITEM_W,
                            left: STICKY_LEFT_ITEM,
                          }}
                          className={`sticky z-20 align-middle ${rowBg}`}
                        >
                          <span className="text-sm font-medium">
                            {row.itemName}
                          </span>
                        </TableCell>

                        {/* Description — sticky */}
                        <TableCell
                          style={{
                            width: COL_DESC_W,
                            minWidth: COL_DESC_W,
                            left: STICKY_LEFT_DESC,
                          }}
                          className={`sticky z-20 align-middle ${rowBg}`}
                        >
                          <span className="text-sm text-muted-foreground">
                            {row.description || "—"}
                          </span>
                        </TableCell>

                        {/* Supplier — sticky (last frozen column) */}
                        <TableCell
                          style={{
                            width: COL_SUP_W,
                            minWidth: COL_SUP_W,
                            left: STICKY_LEFT_SUP,
                          }}
                          className={`sticky z-20 align-middle shadow-[2px_0_6px_-2px_rgba(0,0,0,0.15)] ${rowBg}`}
                        >
                          {hasDetailNoSupplier ? (
                            <div className="flex items-center gap-1 text-sm font-medium text-red-800 dark:text-red-400">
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
                              No suppliers
                            </span>
                          )}
                        </TableCell>

                        {/* Stock — fixed */}
                        <TableCell className="text-center align-middle">
                          <span
                            className={
                              isAtOrBelowRop
                                ? "text-sm font-medium text-red-800 tabular-nums dark:text-red-400"
                                : "text-sm font-medium text-foreground tabular-nums"
                            }
                          >
                            {row.stock}
                          </span>
                        </TableCell>

                        {/* ROP — fixed */}
                        <TableCell className="text-center align-middle">
                          <span className="text-sm text-muted-foreground tabular-nums">
                            {row.rop}
                          </span>
                        </TableCell>

                        {/* Quantity — editable */}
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
                              disabled={!row.included}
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
                                qtyError ? "text-red-500" : "invisible"
                              )}
                            >
                              Whole number
                            </span>
                          </div>
                        </TableCell>

                        <TableCell className="text-center align-middle">
                          <span className="text-sm text-muted-foreground">
                            {row.unit || "—"}
                          </span>
                        </TableCell>

                        <TableCell className="text-right align-middle">
                          {row.price > 0 ? (
                            `₱${row.price.toFixed(2)}`
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>

                        <TableCell className="text-right align-middle font-medium">
                          {row.total > 0 ? `₱${row.total.toFixed(2)}` : "—"}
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

export default RestockItemForm
