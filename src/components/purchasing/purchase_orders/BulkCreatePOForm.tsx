import { useState, useMemo, useCallback, useEffect } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  AlertCircle,
  CheckCircle2,
  XCircle,
  Package,
  Truck,
  Trash2,
  RefreshCw,
  Info,
  Inbox,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import type {
  Supplier,
  Request,
  CreatePurchaseOrderRequest,
  ItemDetail,
  SupplierItem,
  PaymentMethod,
  PaymentTerms,
} from "@/types/purchasing.type"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { createBulkPO } from "@/services/purchasing.service.ts"

interface BulkCreatePOFormProps {
  requests: Request[]
  suppliers: Supplier[]
}

// Helper: Group request items by item_detail_id

interface GroupedItem {
  itemId: string
  itemName: string
  unit: string
  totalQuantity: number
  requestNumbers: string[]
  requestItemIds: number[]
  originalItemDetailIds: string[]
  originalDescriptions: string[]
}

interface MergedPurchaseLine {
  key: string
  itemId: string
  itemName: string
  description: string
  quantity: number
  unitPrice: number
  total: number
  requestItemIds: number[]
  requestNumbers: string[]
  itemDetailId: string
}

function toInputDate(value: string | Date | null | undefined): string {
  if (!value) return ""

  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ""

  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return adjusted.toISOString().split("T")[0]
}

function getMostNeededDateForItems(
  items: GroupedItem[],
  requests: Request[]
): string {
  const neededDates = items.flatMap((item) =>
    item.requestItemIds
      .map(
        (requestItemId) =>
          requests
            .flatMap((request) => request.request_items ?? [])
            .find((requestItem) => requestItem.id === requestItemId)?.needed_at
      )
      .filter((date): date is string => Boolean(date))
  )

  if (neededDates.length === 0) {
    return toInputDate(new Date())
  }

  const earliest = neededDates.reduce((earliestDate, currentDate) => {
    return new Date(currentDate).getTime() < new Date(earliestDate).getTime()
      ? currentDate
      : earliestDate
  })

  return toInputDate(earliest)
}

function groupRequestItems(requests: Request[]): GroupedItem[] {
  const map = new Map<string, GroupedItem>()

  for (const req of requests) {
    for (const ri of req.request_items || []) {
      const detail = ri.item_detail
      if (!detail) continue
      const item = detail.item
      if (!item) continue
      const detailId = ri.item_detail_id
      const itemId = item.id

      if (map.has(detailId)) {
        const existing = map.get(detailId)!
        existing.totalQuantity += Number(ri.quantity)
        existing.requestNumbers.push(req.request_number)
        existing.requestItemIds.push(ri.id)
        existing.originalItemDetailIds.push(ri.item_detail_id)
        if (detail.description) {
          existing.originalDescriptions.push(detail.description)
        }
      } else {
        map.set(detailId, {
          itemId,
          itemName: item.name,
          unit: item.unit,
          totalQuantity: Number(ri.quantity),
          requestNumbers: [req.request_number],
          requestItemIds: [ri.id],
          originalItemDetailIds: [ri.item_detail_id],
          originalDescriptions: detail.description ? [detail.description] : [],
        })
      }
    }
  }
  return Array.from(map.values())
}

// Get all item details for a given item_id from all suppliers
function getItemDetailsMap(
  suppliers: Supplier[],
  itemId: string
): Map<
  string,
  ItemDetail & { supplierList: { supplierId: string; price: number }[] }
> {
  const map = new Map<
    string,
    ItemDetail & { supplierList: { supplierId: string; price: number }[] }
  >()
  for (const supplier of suppliers) {
    for (const detail of supplier.item_details || []) {
      if (detail.item_id === itemId && detail.supplier_item) {
        const supplierItem = detail.supplier_item as SupplierItem
        const detailId = detail.id
        if (map.has(detailId)) {
          const existing = map.get(detailId)!
          existing.supplierList.push({
            supplierId: supplier.id,
            price: Number(supplierItem.price),
          })
        } else {
          map.set(detailId, {
            ...detail,
            supplierList: [
              {
                supplierId: supplier.id,
                price: Number(supplierItem.price),
              },
            ],
          })
        }
      }
    }
  }
  return map
}

export function BulkCreatePOForm({
  requests,
  suppliers,
}: BulkCreatePOFormProps) {
  // ── State ──
  const [req, setReq] = useState<Request[]>(requests)
  const [included, setIncluded] = useState<Record<number, boolean>>({})
  const [selectedItemId, setSelectedItemId] = useState<Record<number, string>>(
    {}
  )
  const [selectedDetailId, setSelectedDetailId] = useState<
    Record<number, string>
  >({})
  const [selectedSupplierId, setSelectedSupplierId] = useState<
    Record<number, string>
  >({})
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
  const [rejectedItems, setRejectedItems] = useState<
    Record<number, { supplierId: string; reason: string }>
  >({})
  const [rejectDialogOpen, setRejectDialogOpen] = useState<number | null>(null)
  const [rejectReason, setRejectReason] = useState("")

  const groupedItems = useMemo(() => groupRequestItems(req), [req])

  // Compute all available items (from suppliers)
  const allAvailableItems = useMemo(() => {
    return suppliers
      .flatMap((s) => s.item_details || [])
      .map((d) => d.item)
      .filter((item): item is NonNullable<typeof item> => item !== undefined)
      .reduce(
        (acc, item) => {
          if (!acc.some((i) => i.id === item.id)) {
            acc.push(item)
          }
          return acc
        },
        [] as { id: string; name: string; unit: string }[]
      )
  }, [suppliers])

  // For each grouped item, compute available items, details, suppliers
  const itemsWithOptions = useMemo(() => {
    return groupedItems.map((group, index) => {
      const itemOptions = allAvailableItems.map((item) => {
        const detailsMap = getItemDetailsMap(suppliers, item.id)
        const details = Array.from(detailsMap.values()).map((d) => ({
          ...d,
          suppliers: d.supplierList.sort((a, b) => a.price - b.price),
        }))
        return { ...item, details }
      })

      let defaultItemId = ""
      let defaultDetailId = ""
      let defaultSupplierId = ""

      const hasSupplierForOriginalDetail = group.originalItemDetailIds.some(
        (detailId) => {
          return suppliers.some((supplier) =>
            supplier.item_details?.some(
              (d) => d.id === detailId && d.supplier_item
            )
          )
        }
      )

      const originalAvailable = itemOptions.find(
        (opt) => opt.id === group.itemId
      )
      if (hasSupplierForOriginalDetail && originalAvailable) {
        defaultItemId = group.itemId
        const originalDetail = originalAvailable.details.find((d) =>
          group.originalItemDetailIds.includes(d.id)
        )
        if (originalDetail) {
          defaultDetailId = originalDetail.id
          defaultSupplierId = originalDetail.suppliers[0]?.supplierId || ""
        } else {
          const firstDetail = originalAvailable.details[0]
          defaultDetailId = firstDetail.id
          defaultSupplierId = firstDetail.suppliers[0]?.supplierId || ""
        }
      } else if (originalAvailable && originalAvailable.details.length > 0) {
        defaultItemId = group.itemId
        const firstDetail = originalAvailable.details[0]
        defaultDetailId = firstDetail.id
        defaultSupplierId = firstDetail.suppliers[0]?.supplierId || ""
      }

      const selectedItem = selectedItemId[index] || defaultItemId
      const selectedDetail = selectedDetailId[index] || defaultDetailId
      const selectedSupplier = selectedSupplierId[index] || defaultSupplierId

      const selectedItemOpt = itemOptions.find((opt) => opt.id === selectedItem)
      const details = selectedItemOpt?.details || []
      const selectedDetailObj = details.find((d) => d.id === selectedDetail)
      const supplierOptions = selectedDetailObj?.suppliers || []

      return {
        ...group,
        index,
        itemOptions,
        selectedItem,
        details,
        selectedDetail,
        supplierOptions,
        selectedSupplier,
        hasOriginalSupplier: hasSupplierForOriginalDetail,
      }
    })
  }, [
    groupedItems,
    allAvailableItems,
    suppliers,
    selectedItemId,
    selectedDetailId,
    selectedSupplierId,
  ])

  // ── Initialise state ──
  useState(() => {
    const inc: Record<number, boolean> = {}
    const itemId: Record<number, string> = {}
    const detailId: Record<number, string> = {}
    const supplierId: Record<number, string> = {}
    const tax: Record<string, number> = {}
    const payment: Record<string, PaymentMethod> = {}
    const terms: Record<string, PaymentTerms> = {}
    const shipping: Record<string, number> = {}

    for (const supplier of suppliers) {
      tax[supplier.id] = 0
      payment[supplier.id] = "cash"
      terms[supplier.id] = "on_purchase"
      shipping[supplier.id] = 0
    }

    for (const item of itemsWithOptions) {
      inc[item.index] = item.hasOriginalSupplier
      itemId[item.index] = item.selectedItem
      detailId[item.index] = item.selectedDetail
      supplierId[item.index] = item.selectedSupplier
    }

    setIncluded(inc)
    setSelectedItemId(itemId)
    setSelectedDetailId(detailId)
    setSelectedSupplierId(supplierId)
    setTaxes(tax)
    setPaymentMethods(payment)
    setPaymentTerms(terms)
    setShippingCharges(shipping)
  })

  // ── Handlers ──
  function handleToggle(index: number) {
    if (!included[index] && rejectedItems[index]) {
      const newRejected = { ...rejectedItems }
      delete newRejected[index]
      setRejectedItems(newRejected)
    }
    setIncluded((prev) => ({ ...prev, [index]: !prev[index] }))
  }

  function handleItemChange(index: number, newItemId: string) {
    setSelectedItemId((prev) => ({ ...prev, [index]: newItemId }))
    const item = itemsWithOptions[index]?.itemOptions.find(
      (opt) => opt.id === newItemId
    )
    if (item && item.details.length > 0) {
      const firstDetail = item.details[0]
      setSelectedDetailId((prev) => ({
        ...prev,
        [index]: firstDetail.id,
      }))
      const supplier = firstDetail.suppliers[0]
      setSelectedSupplierId((prev) => ({
        ...prev,
        [index]: supplier?.supplierId || "",
      }))
    } else {
      setSelectedDetailId((prev) => ({ ...prev, [index]: "" }))
      setSelectedSupplierId((prev) => ({ ...prev, [index]: "" }))
    }
  }

  function handleDetailChange(index: number, newDetailId: string | null) {
    const detailId = newDetailId ?? ""
    setSelectedDetailId((prev) => ({ ...prev, [index]: detailId }))
    const detail = itemsWithOptions[index]?.details.find(
      (d) => d.id === detailId
    )
    if (detail && detail.suppliers.length > 0) {
      setSelectedSupplierId((prev) => ({
        ...prev,
        [index]: detail.suppliers[0].supplierId,
      }))
    } else {
      setSelectedSupplierId((prev) => ({ ...prev, [index]: "" }))
    }
  }

  function handleSupplierChange(index: number, supplierId: string) {
    setSelectedSupplierId((prev) => ({ ...prev, [index]: supplierId }))
  }

  function openRejectDialog(index: number) {
    setRejectDialogOpen(index)
    setRejectReason("")
  }

  function confirmReject(index: number) {
    if (!rejectReason.trim()) {
      alert("Please provide a reason for rejection.")
      return
    }
    const supplierId = selectedSupplierId[index] || ""
    setRejectedItems((prev) => ({
      ...prev,
      [index]: { supplierId, reason: rejectReason.trim() },
    }))
    setIncluded((prev) => ({ ...prev, [index]: false }))
    setRejectDialogOpen(null)
    setRejectReason("")
  }

  function undoReject(index: number) {
    const newRejected = { ...rejectedItems }
    delete newRejected[index]
    setRejectedItems(newRejected)
    const item = itemsWithOptions[index]
    if (item && item.hasOriginalSupplier) {
      setIncluded((prev) => ({ ...prev, [index]: true }))
    }
  }

  // ── Helpers for current values ──
  function getCurrentSupplier(index: number): Supplier | undefined {
    const sid = selectedSupplierId[index]
    if (!sid) return undefined
    return suppliers.find((s) => s.id === sid)
  }

  const getCurrentDetail = useCallback(
    (index: number): ItemDetail | undefined => {
      const did = selectedDetailId[index]
      if (!did) return undefined
      for (const s of suppliers) {
        const found = s.item_details?.find((d) => d.id === did)
        if (found) return found
      }
      return undefined
    },
    [selectedDetailId, suppliers]
  )

  const getPrice = useCallback(
    (index: number): number => {
      const detailId = selectedDetailId[index]
      const supplierId = selectedSupplierId[index]
      if (!detailId || !supplierId) return 0
      const itemOption = itemsWithOptions[index]
      if (!itemOption) return 0
      const detail = itemOption.details.find((d) => d.id === detailId)
      if (!detail) return 0
      const supplierPrice = detail.suppliers.find(
        (s) => s.supplierId === supplierId
      )
      return supplierPrice?.price || 0
    },
    [itemsWithOptions, selectedDetailId, selectedSupplierId]
  )

  // ── Group by supplier ──
  const supplierGroups = useMemo(() => {
    const groups: Record<
      string,
      {
        supplier: Supplier
        items: MergedPurchaseLine[]
        subtotal: number
      }
    > = {}

    for (let i = 0; i < groupedItems.length; i++) {
      const item = groupedItems[i]
      if (!included[i]) continue

      const supplierId = selectedSupplierId[i]
      if (!supplierId) continue

      const supplier = suppliers.find((s) => s.id === supplierId)
      if (!supplier) continue

      const detailId = selectedDetailId[i] || ""
      const detail = getCurrentDetail(i)
      const price = getPrice(i)
      const quantity = item.totalQuantity
      const total = price * quantity
      const itemKey = `${supplierId}:${detailId}`

      if (!groups[supplierId]) {
        groups[supplierId] = {
          supplier,
          items: [],
          subtotal: 0,
        }
      }

      const existingItem = groups[supplierId].items.find(
        (line) => line.key === itemKey
      )

      if (existingItem) {
        existingItem.quantity += quantity
        existingItem.total += total
        existingItem.requestItemIds = Array.from(
          new Set([...existingItem.requestItemIds, ...item.requestItemIds])
        )
        existingItem.requestNumbers = Array.from(
          new Set([...existingItem.requestNumbers, ...item.requestNumbers])
        )
      } else {
        groups[supplierId].items.push({
          key: itemKey,
          itemId: item.itemId,
          itemName: detail?.item?.name || item.itemName,
          description: detail?.description || "",
          quantity,
          unitPrice: price,
          total,
          requestItemIds: [...item.requestItemIds],
          requestNumbers: [...item.requestNumbers],
          itemDetailId: detailId,
        })
      }

      groups[supplierId].subtotal += total
    }

    return groups
  }, [
    getCurrentDetail,
    getPrice,
    groupedItems,
    included,
    selectedDetailId,
    selectedSupplierId,
    suppliers,
  ])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPoNeededDates((prev) => {
      const next = { ...prev }
      let changed = false

      for (const supplierId of Object.keys(supplierGroups)) {
        const defaultDate = getMostNeededDateForItems(
          groupedItems.filter((_, index) => {
            return included[index] && selectedSupplierId[index] === supplierId
          }),
          req
        )

        if (!next[supplierId]) {
          next[supplierId] = defaultDate
          changed = true
        }
      }

      for (const supplierId of Object.keys(prev)) {
        if (!supplierGroups[supplierId] && next[supplierId]) {
          delete next[supplierId]
          changed = true
        }
      }

      return changed ? next : prev
    })
  }, [groupedItems, included, req, selectedSupplierId, supplierGroups])

  function handleNeededAtChange(supplierId: string, value: string) {
    setPoNeededDates((prev) => ({ ...prev, [supplierId]: value }))
  }

  // ── Tax & Payment ──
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

  function handlePaymentMethodChange(supplierId: string, value: string) {
    setPaymentMethods((prev) => ({
      ...prev,
      [supplierId]: value as PaymentMethod,
    }))
  }

  function handlePaymentTermsChange(supplierId: string, value: string) {
    setPaymentTerms((prev) => ({
      ...prev,
      [supplierId]: value as PaymentTerms,
    }))

    // Pay-on-purchase orders are settled in cash, so drop any cheque method.
    if (value === "on_purchase") {
      setPaymentMethods((prev) => ({ ...prev, [supplierId]: "cash" }))
    }
  }

  function buildPayload(): CreatePurchaseOrderRequest {
    const purchaseOrders: CreatePurchaseOrderRequest["purchase_orders"] = []
    const allRejectedItems: { request_item_id: number; reason: string }[] = []

    for (const [supplierId, group] of Object.entries(supplierGroups)) {
      const purchaseItems: CreatePurchaseOrderRequest["purchase_orders"][0]["purchase_items"] =
        []
      let orderSubtotal = 0

      for (const item of group.items) {
        purchaseItems.push({
          request_item_ids: item.requestItemIds,
          item_detail_id: item.itemDetailId,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          total: item.total,
        })
        orderSubtotal += item.total
      }

      const taxPercentage = taxes[supplierId] ?? 0
      const taxAmount = orderSubtotal * (taxPercentage / 100)
      const shippingCharge = shippingCharges[supplierId] ?? 0
      const total = orderSubtotal + taxAmount + shippingCharge

      purchaseOrders.push({
        supplier_id: supplierId,
        sub_total: orderSubtotal,
        total,
        payment_method: paymentMethods[supplierId] ?? "cash",
        payment_terms: paymentTerms[supplierId] ?? "on_purchase",
        shipping_charge: shippingCharge,
        needed_at:
          poNeededDates[supplierId] ||
          getMostNeededDateForItems(
            groupedItems.filter((_, index) => {
              return included[index] && selectedSupplierId[index] === supplierId
            }),
            req
          ),
        tax_percentage: taxPercentage,
        tax_amount: taxAmount,
        purchase_items: purchaseItems,
      })
    }

    for (const [idx, data] of Object.entries(rejectedItems)) {
      const item = groupedItems[Number(idx)]
      if (item) {
        for (const reqId of item.requestItemIds) {
          allRejectedItems.push({
            request_item_id: reqId,
            reason: data.reason,
          })
        }
      }
    }

    return {
      purchase_orders: purchaseOrders,
      rejected_items: allRejectedItems,
    }
  }

  async function handleSubmit() {
    try {
      const payload = buildPayload()

      if (payload.purchase_orders.some((po) => !po.needed_at)) {
        toast.error("Set a Needed At date for every purchase order.")
        return
      }

      const response = await createBulkPO(payload)

      // ✅ 1. Collect all request item IDs that were processed
      const processedIds = new Set<number>()

      // Purchased items
      payload.purchase_orders.forEach((order) => {
        order.purchase_items.forEach((item) => {
          item.request_item_ids.forEach((id) => processedIds.add(id))
        })
      })

      // Rejected items
      payload.rejected_items.forEach((item) => {
        processedIds.add(item.request_item_id)
      })

      setReq((prev) =>
        prev
          .map((request) => ({
            ...request,
            request_items: request.request_items?.filter(
              (ri) => !processedIds.has(ri.id)
            ),
          }))
          .filter((r) => (r.request_items?.length ?? 0) > 0)
      )

      setIncluded({})
      setSelectedItemId({})
      setSelectedDetailId({})
      setSelectedSupplierId({})
      setRejectedItems({})
      setRejectDialogOpen(null)
      setRejectReason("")

      toast.success(response?.message)
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.response) {
        if (axiosError.response.status >= 400) {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error
          toast.error(axiosError.response.data.message)
        }
      }
    }
  }

  // ── Counts ──
  const totalItems = groupedItems.length
  const includedCount = groupedItems.filter((_, i) => included[i]).length
  const rejectedCount = Object.keys(rejectedItems).length
  const excludedCount = totalItems - includedCount - rejectedCount

  if (req.length <= 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
        <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
          <Inbox
            className="h-12 w-12 text-blue-500 dark:text-blue-400"
            strokeWidth={1.5}
          />
        </div>
        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
          No Request Items Found
        </h3>

        <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
          Requests items are empty.
        </p>
      </div>
    )
  }
  // ── Render ──
  return (
    <div className="space-y-6">
      {/* ─── Header Badges ─── */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="gap-1">
          <CheckCircle2 className="h-3 w-3 text-green-500" />
          {includedCount} included
        </Badge>
        {rejectedCount > 0 && (
          <Badge
            variant="outline"
            className="gap-1 border-red-400 text-red-500"
          >
            <XCircle className="h-3 w-3" />
            {rejectedCount} rejected
          </Badge>
        )}
        {excludedCount > 0 && (
          <Badge variant="outline" className="gap-1 text-muted-foreground">
            <AlertCircle className="h-3 w-3" />
            {excludedCount} excluded
          </Badge>
        )}
      </div>

      {/* ─── Info Banner ─── */}
      <div className="rounded-md border bg-muted/30 p-4">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 text-muted-foreground" />
          <div>
            <p className="font-medium text-foreground">
              Items are auto‑included only if the{" "}
              <strong>exact requested description</strong> is available from a
              supplier.
            </p>
            <p className="text-sm text-muted-foreground">
              If a description is unavailable, the item is excluded. You can
              still include it by checking the box and selecting an alternative
              description.
            </p>
          </div>
        </div>
      </div>

      {/* ─── Table ─── */}
      <div className="w-full overflow-x-auto rounded-md border">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-12.5">Include</TableHead>
              <TableHead>Requested Item</TableHead>
              <TableHead className="min-w-80">Requested Description</TableHead>
              <TableHead className="text-center">Qty</TableHead>
              <TableHead>Purchase Item</TableHead>
              <TableHead>Purchase Description</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">Subtotal</TableHead>
              <TableHead className="text-xs">From Requests</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {itemsWithOptions.map((item, idx) => {
              const isIncluded = included[idx] ?? false
              const isRejected = !!rejectedItems[idx]
              const supplier = getCurrentSupplier(idx)
              const detail = getCurrentDetail(idx)
              const price = getPrice(idx)
              const subtotal = price * item.totalQuantity
              const hasNoSupplierForRequested = !item.hasOriginalSupplier
              const isDisabled = !isIncluded || isRejected

              const currentItemId = selectedItemId[idx] || ""
              const currentItemOptions = item.itemOptions
              const currentItemName =
                currentItemOptions.find((opt) => opt.id === currentItemId)
                  ?.name || "Select item"
              const detailsForItem =
                currentItemOptions.find((opt) => opt.id === currentItemId)
                  ?.details || []
              const currentDetailId = selectedDetailId[idx] || ""
              const supplierOptions =
                detailsForItem.find((d) => d.id === currentDetailId)
                  ?.suppliers || []

              const originalDescription = Array.from(
                new Set(
                  item.originalDescriptions
                    .map((desc) => desc.trim())
                    .filter(Boolean)
                )
              ).join(" / ")
              const rejectionReason = isRejected
                ? rejectedItems[idx]?.reason
                : ""

              return (
                <TableRow
                  key={idx}
                  className={cn(
                    "transition-colors duration-150",
                    !isIncluded &&
                      !isRejected &&
                      !hasNoSupplierForRequested &&
                      "opacity-50",
                    isRejected && [
                      "border-l-4 border-l-red-500 bg-red-50/60 dark:bg-red-950/20",
                      "text-muted-foreground",
                    ],
                    hasNoSupplierForRequested &&
                      !isIncluded &&
                      !isRejected &&
                      "bg-yellow-50/40 dark:bg-yellow-950/5"
                  )}
                >
                  <TableCell>
                    <Checkbox
                      checked={isIncluded}
                      onCheckedChange={() => handleToggle(idx)}
                      disabled={isRejected}
                    />
                  </TableCell>

                  {/* ─── Requested (Read-only) ─── */}
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <span>{item.itemName}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {item.unit}
                    </div>
                    {hasNoSupplierForRequested && (
                      <Badge
                        variant="outline"
                        className="mt-1 border-red-400 bg-red-50 text-red-600 dark:bg-red-950/20"
                      >
                        <AlertCircle className="mr-1 h-3 w-3" />
                        No supplier for this item
                      </Badge>
                    )}
                    {isRejected && (
                      <div className="mt-2 text-xs text-red-600 dark:text-red-400">
                        <span className="font-semibold">Rejected:</span>{" "}
                        {rejectionReason}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="wrap-break-word whitespace-normal">
                    <div className="wrap-break-word whitespace-normal">
                      {originalDescription || "—"}
                    </div>
                  </TableCell>

                  <TableCell className="text-center">
                    {item.totalQuantity}
                  </TableCell>

                  {/* ─── Purchase Item ─── */}
                  <TableCell>
                    <Select
                      value={currentItemId}
                      onValueChange={(val) =>
                        handleItemChange(idx, val as string)
                      }
                      disabled={isDisabled}
                    >
                      <SelectTrigger className="w-40">
                        <span className="truncate">{currentItemName}</span>
                      </SelectTrigger>
                      <SelectContent>
                        {currentItemOptions.map((opt) => (
                          <SelectItem key={opt.id} value={opt.id}>
                            {opt.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>

                  {/* ─── Purchase Description ─── */}
                  <TableCell className="max-w-xs wrap-break-word whitespace-normal">
                    {detailsForItem.length > 0 ? (
                      <Select
                        value={currentDetailId}
                        onValueChange={(val) => handleDetailChange(idx, val)}
                        disabled={isDisabled || !currentItemId}
                      >
                        <SelectTrigger className="w-40">
                          <span className="truncate">
                            {detailsForItem.find(
                              (d) => d.id === currentDetailId
                            )?.description || "Select"}
                          </span>
                        </SelectTrigger>
                        <SelectContent>
                          {detailsForItem.map((d) => (
                            <SelectItem key={d.id} value={String(d.id)}>
                              <span className="truncate">{d.description}</span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-muted-foreground">No options</span>
                    )}
                  </TableCell>

                  {/* ─── Supplier ─── */}
                  <TableCell>
                    {supplierOptions.length > 0 ? (
                      <Select
                        value={selectedSupplierId[idx] || ""}
                        onValueChange={(val) =>
                          handleSupplierChange(idx, val as string)
                        }
                        disabled={isDisabled || !currentDetailId}
                      >
                        <SelectTrigger className="w-40">
                          <span className="truncate">
                            {selectedSupplierId[idx]
                              ? suppliers.find(
                                  (s) => s.id === selectedSupplierId[idx]
                                )?.name
                              : "Select supplier"}
                          </span>
                        </SelectTrigger>
                        <SelectContent>
                          {supplierOptions.map((s) => (
                            <SelectItem key={s.supplierId} value={s.supplierId}>
                              {
                                suppliers.find((sup) => sup.id === s.supplierId)
                                  ?.name
                              }{" "}
                              (₱{s.price.toFixed(2)})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-muted-foreground">
                        No suppliers
                      </span>
                    )}
                  </TableCell>

                  <TableCell className="text-right">
                    {!isRejected && supplier && detail
                      ? `₱${price.toFixed(2)}`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {!isRejected && supplier && detail
                      ? `₱${subtotal.toFixed(2)}`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="flex flex-col space-y-0.5">
                      {item.requestNumbers.map((reqNum, index) => (
                        <span key={index} className="whitespace-nowrap">
                          {reqNum}
                        </span>
                      ))}
                    </div>
                  </TableCell>

                  {/* ─── Actions ─── */}
                  <TableCell className="text-right">
                    {isRejected ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => undoReject(idx)}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-green-600"
                      >
                        <RefreshCw className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openRejectDialog(idx)}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {/* ─── Rejection Dialog ─── */}
      <Dialog
        open={rejectDialogOpen !== null}
        onOpenChange={(open) => {
          if (!open) setRejectDialogOpen(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Item</DialogTitle>
            <DialogDescription>
              Provide a reason for rejecting this item. This will be recorded
              for audit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="reject-reason">Reason for rejection</Label>
              <Textarea
                id="reject-reason"
                placeholder="e.g., Budget constraints, supplier cannot deliver, etc."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (rejectDialogOpen !== null) {
                  confirmReject(rejectDialogOpen)
                }
              }}
            >
              Reject Item
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── PO Preview Cards ─── */}
      {Object.keys(supplierGroups).length > 0 && (
        <>
          <Separator />
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
              <Package className="h-5 w-5 text-primary" />
              Purchase Orders to be Created
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({Object.keys(supplierGroups).length} PO
                {Object.keys(supplierGroups).length > 1 ? "s" : ""})
              </span>
            </h3>

            {Object.entries(supplierGroups).map(([supplierId, group]) => {
              const taxPercentage = taxes[supplierId] ?? 0
              const paymentMethod = paymentMethods[supplierId] ?? "cash"
              const paymentTerm = paymentTerms[supplierId] ?? "on_purchase"
              const shippingCharge = shippingCharges[supplierId] ?? 0
              const taxAmount = group.subtotal * (taxPercentage / 100)
              const total = group.subtotal + taxAmount + shippingCharge

              return (
                <Card key={supplierId} className="border-primary/10">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Truck className="h-4 w-4 text-primary" />
                      {group.supplier.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Item</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead className="text-right">Qty</TableHead>
                            <TableHead className="text-right">
                              Unit Price
                            </TableHead>
                            <TableHead className="text-right">
                              Subtotal
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {group.items.map((item) => (
                            <TableRow key={item.key}>
                              <TableCell className="font-medium">
                                {item.itemName}
                              </TableCell>
                              <TableCell className="max-w-xs wrap-break-word whitespace-normal">
                                {item.description || "—"}
                              </TableCell>
                              <TableCell className="text-right">
                                {item.quantity}
                              </TableCell>
                              <TableCell className="text-right">
                                ₱{item.unitPrice.toFixed(2)}
                              </TableCell>
                              <TableCell className="text-right font-medium">
                                ₱{item.total.toFixed(2)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    {/* ─── Tax & Payment ─── */}
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                      <div className="space-y-1">
                        <Label
                          htmlFor={`needed-${supplierId}`}
                          className="text-xs text-muted-foreground"
                        >
                          Needed At <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id={`needed-${supplierId}`}
                          type="date"
                          value={poNeededDates[supplierId] || ""}
                          onChange={(e) =>
                            handleNeededAtChange(supplierId, e.target.value)
                          }
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label
                          htmlFor={`tax-${supplierId}`}
                          className="text-xs text-muted-foreground"
                        >
                          Tax %
                        </Label>
                        <Input
                          id={`tax-${supplierId}`}
                          type="number"
                          min={0}
                          max={100}
                          value={taxPercentage}
                          onChange={(e) =>
                            handleTaxChange(supplierId, e.target.value)
                          }
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label
                          htmlFor={`shipping-${supplierId}`}
                          className="text-xs text-muted-foreground"
                        >
                          Shipping Charge
                        </Label>
                        <Input
                          id={`shipping-${supplierId}`}
                          type="number"
                          min={0}
                          step="0.01"
                          value={shippingCharge}
                          onChange={(e) =>
                            handleShippingChargeChange(
                              supplierId,
                              e.target.value
                            )
                          }
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label
                          htmlFor={`payment-method-${supplierId}`}
                          className="text-xs text-muted-foreground"
                        >
                          Payment Method
                        </Label>
                        <Select
                          value={paymentMethod}
                          onValueChange={(val) =>
                            handlePaymentMethodChange(supplierId, val ?? "")
                          }
                        >
                          <SelectTrigger className="h-8 w-full">
                            <span className="capitalize">
                              {paymentMethod}
                            </span>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="cash">Cash</SelectItem>
                            {paymentTerm === "net_15" && (
                              <SelectItem value="cheque">Cheque</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label
                          htmlFor={`payment-terms-${supplierId}`}
                          className="text-xs text-muted-foreground"
                        >
                          Payment Terms
                        </Label>
                        <Select
                          value={paymentTerm}
                          onValueChange={(val) =>
                            handlePaymentTermsChange(supplierId, val ?? "")
                          }
                        >
                          <SelectTrigger className="h-8 w-full">
                            <span>
                              {paymentTerm === "on_purchase" ? "Pay on Purchase" : "Net 15"}
                            </span>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="on_purchase">Pay on Purchase</SelectItem>
                            <SelectItem value="net_15">Net 15</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="flex flex-col items-end space-y-1">
                      <div className="flex w-full max-w-xs justify-between gap-6 text-sm">
                        <span className="text-muted-foreground">Subtotal:</span>
                        <span className="font-medium">
                          ₱{group.subtotal.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex w-full max-w-xs justify-between gap-6 text-sm">
                        <span className="text-muted-foreground">
                          Tax ({taxPercentage}%):
                        </span>
                        <span className="font-medium">
                          ₱{taxAmount.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex w-full max-w-xs justify-between gap-6 text-sm">
                        <span className="text-muted-foreground">
                          Shipping Charge:
                        </span>
                        <span className="font-medium">
                          ₱{shippingCharge.toFixed(2)}
                        </span>
                      </div>
                      <Separator className="my-1 max-w-xs" />
                      <div className="flex w-full max-w-xs justify-between gap-6 text-base font-bold">
                        <span>Total:</span>
                        <span>₱{total.toFixed(2)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </>
      )}

      <div className="flex justify-end gap-2 border-t pt-4">
        <Button
          className="w-80 cursor-pointer p-5"
          onClick={handleSubmit}
          disabled={
            Object.keys(supplierGroups).length === 0 &&
            Object.keys(rejectedItems).length === 0
          }
        >
          Create PO(s) or Reject Items
        </Button>
      </div>
    </div>
  )
}
