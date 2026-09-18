import { useState, useMemo, useCallback, useEffect, useRef } from "react"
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
  Link2,
  Unlink,
  PlusCircle,
  Lock,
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
  RequestItem,
  ItemDetail,
  SupplierItem,
  PurchaseOrder,
} from "@/types/purchasing.type"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { convertToPO } from "@/services/purchasing.service.ts"
import AttachPODialog from "./AttachPODialog"

// ── Request payload type (mirrors backend validation) ──
export interface ConvertoToPORequest {
  purchase_orders: {
    id: PurchaseOrder["id"] | null
    sub_total: number
    supplier_id: Supplier["id"]
    status: "draft" | "pending"
    total: number
    mode_of_payment: "cash" | "credit" | "cod"
    due_date: string | null
    tax_percentage: number
    tax_amount: number
    purchase_items: {
      request_item_id: RequestItem["id"]
      item_detail_id: ItemDetail["id"]
      quantity: number
      unit_price: number
      total: number
    }[]
  }[]
  rejected_items: {
    request_item_id: RequestItem["id"]
    reason: string
  }[]
}

type PoStatus = "draft" | "pending"
type PaymentMode = "cash" | "credit" | "cod"

interface ConvertToPoProps {
  request: Request
  suppliers: Supplier[]
}

interface GroupedItem {
  itemId: string
  itemName: string
  unit: string
  originalQuantity: number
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

interface SupplierGroup {
  supplier: Supplier
  items: MergedPurchaseLine[]
  subtotal: number
}

type DetailWithSuppliers = ItemDetail & {
  suppliers: { supplierId: string; price: number }[]
}

type ItemOption = {
  id: string
  name: string
  unit: string
  details: DetailWithSuppliers[]
}

function toInputDate(value: string | Date | null | undefined): string {
  if (!value) return ""
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return adjusted.toISOString().split("T")[0]
}

function formatNumber(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—"
  const num = Number(value)
  if (Number.isNaN(num)) return "—"
  return num.toString()
}

function getSupplierItem(detail: ItemDetail): SupplierItem | undefined {
  return (
    detail.pivot ??
    detail.supplier_item ??
    (detail as unknown as { pivot?: SupplierItem }).pivot
  )
}

function getMostNeededDateForItems(
  items: GroupedItem[],
  request: Request
): string {
  const neededDates = items.flatMap((item) =>
    item.requestItemIds
      .map(
        (requestItemId) =>
          request.request_items?.find((ri) => ri.id === requestItemId)
            ?.needed_at
      )
      .filter((date): date is string => Boolean(date))
  )

  if (neededDates.length === 0) return toInputDate(new Date())

  const earliest = neededDates.reduce((earliestDate, currentDate) => {
    return new Date(currentDate).getTime() < new Date(earliestDate).getTime()
      ? currentDate
      : earliestDate
  })

  return toInputDate(earliest)
}

function extractRequestItems(request: Request): GroupedItem[] {
  const map = new Map<string, GroupedItem>()

  for (const ri of request.request_items || []) {
    const detail = ri.item_detail
    if (!detail) continue
    const item = detail.item
    if (!item) continue

    const detailId = ri.item_detail_id
    const itemId = item.id
    const remaining = Number(ri.remaining_quantity ?? ri.quantity ?? 0)
    const original = Number(ri.quantity ?? 0)

    if (map.has(detailId)) {
      const existing = map.get(detailId)!
      existing.totalQuantity += remaining
      existing.originalQuantity += original
      existing.requestNumbers.push(request.request_number)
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
        totalQuantity: remaining,
        originalQuantity: original,
        requestNumbers: [request.request_number],
        requestItemIds: [ri.id],
        originalItemDetailIds: [ri.item_detail_id],
        originalDescriptions: detail.description ? [detail.description] : [],
      })
    }
  }

  return Array.from(map.values())
}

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
      const supplierItem = getSupplierItem(detail)
      if (detail.item_id === itemId && supplierItem) {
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

/**
 * Focused dialog used when a requested item has no supplier.
 * Lets the user pick item → description → supplier and confirm.
 */
function AddSupplierDialog({
  open,
  onOpenChange,
  itemName,
  itemOptions,
  suppliers,
  initial,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  itemName: string
  itemOptions: ItemOption[]
  suppliers: Supplier[]
  initial: { itemId: string; detailId: string; supplierId: string }
  onConfirm: (itemId: string, detailId: string, supplierId: string) => void
}) {
  const [itemId, setItemId] = useState(initial.itemId)
  const [detailId, setDetailId] = useState(initial.detailId)
  const [supplierId, setSupplierId] = useState(initial.supplierId)

  useEffect(() => {
    if (open) {
      setItemId(initial.itemId)
      setDetailId(initial.detailId)
      setSupplierId(initial.supplierId)
    }
  }, [open, initial.itemId, initial.detailId, initial.supplierId])

  const selectedItem = itemOptions.find((o) => o.id === itemId)
  const details = selectedItem?.details || []
  const selectedDetail = details.find((d) => d.id === detailId)
  const supplierOptions = selectedDetail?.suppliers || []

  function handleItemChange(newItemId: string) {
    setItemId(newItemId)
    const item = itemOptions.find((o) => o.id === newItemId)
    if (item && item.details.length > 0) {
      const first = item.details[0]
      setDetailId(first.id)
      setSupplierId(first.suppliers[0]?.supplierId || "")
    } else {
      setDetailId("")
      setSupplierId("")
    }
  }

  function handleDetailChange(newDetailId: string) {
    setDetailId(newDetailId)
    const detail = details.find((d) => d.id === newDetailId)
    if (detail && detail.suppliers.length > 0) {
      setSupplierId(detail.suppliers[0].supplierId)
    } else {
      setSupplierId("")
    }
  }

  const canConfirm = !!itemId && !!detailId && !!supplierId

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Supplier</DialogTitle>
          <DialogDescription>
            The requested description for <strong>{itemName}</strong> has no
            supplier. Pick an alternative description and supplier to include
            it.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Purchase Item</Label>
            <Select value={itemId} onValueChange={handleItemChange}>
              <SelectTrigger className="w-full">
                <span className="truncate">
                  {itemOptions.find((o) => o.id === itemId)?.name ||
                    "Select item"}
                </span>
              </SelectTrigger>
              <SelectContent>
                {itemOptions.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Purchase Description</Label>
            {details.length > 0 ? (
              <Select value={detailId} onValueChange={handleDetailChange}>
                <SelectTrigger className="w-full">
                  <span className="truncate">
                    {details.find((d) => d.id === detailId)?.description ||
                      "Select description"}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  {details.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      <span className="truncate">{d.description}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-sm text-muted-foreground">
                No descriptions available.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Supplier</Label>
            {supplierOptions.length > 0 ? (
              <Select value={supplierId} onValueChange={setSupplierId}>
                <SelectTrigger className="w-full">
                  <span className="truncate">
                    {supplierId
                      ? suppliers.find((s) => s.id === supplierId)?.name
                      : "Select supplier"}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  {supplierOptions.map((s) => (
                    <SelectItem key={s.supplierId} value={s.supplierId}>
                      {suppliers.find((sup) => sup.id === s.supplierId)?.name}{" "}
                      (₱{s.price.toFixed(2)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-sm text-muted-foreground">
                No suppliers for this description.
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => onConfirm(itemId, detailId, supplierId)}
            disabled={!canConfirm}
          >
            Add Supplier
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ConvertToPoForm({ request, suppliers }: ConvertToPoProps) {
  // ── State ──
  const [req, setReq] = useState<Request>(request)
  const [included, setIncluded] = useState<Record<number, boolean>>({})
  const [quantities, setQuantities] = useState<Record<number, number>>({})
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
  const [paymentModes, setPaymentModes] = useState<Record<string, PaymentMode>>(
    {}
  )
  const [poDueDates, setPoDueDates] = useState<Record<string, string>>({})
  const [poStatuses, setPoStatuses] = useState<Record<string, PoStatus>>({})
  const [attachedPos, setAttachedPos] = useState<Record<string, PurchaseOrder>>(
    {}
  )
  const [rejectedItems, setRejectedItems] = useState<
    Record<number, { supplierId: string; reason: string }>
  >({})
  const [rejectDialogOpen, setRejectDialogOpen] = useState<number | null>(null)
  const [rejectReason, setRejectReason] = useState("")

  const [attachDialogSupplierId, setAttachDialogSupplierId] = useState<
    string | null
  >(null)

  const [addSupplierIndex, setAddSupplierIndex] = useState<number | null>(null)

  const groupedItems = useMemo(() => extractRequestItems(req), [req])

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

  /**
   * Map of item id → list of row indices that currently own it.
   * Used to hide an item from a row's dropdown when another row owns it.
   */
  const itemIdOwners = useMemo(() => {
    const map = new Map<string, number[]>()
    for (const key of Object.keys(selectedItemId)) {
      const idx = Number(key)
      const id = selectedItemId[idx]
      if (!id) continue
      if (!map.has(id)) map.set(id, [])
      map.get(id)!.push(idx)
    }
    return map
  }, [selectedItemId])

  /**
   * Returns true if `itemId` is "taken" by a row other than `currentIdx`.
   * If it's taken by another row, the current row can't select it.
   */
  const isItemTakenByOtherRow = useCallback(
    (itemId: string, currentIdx: number): boolean => {
      const owners = itemIdOwners.get(itemId)
      if (!owners || owners.length === 0) return false
      return owners.some((owner) => owner !== currentIdx)
    },
    [itemIdOwners]
  )

  const itemsWithOptions = useMemo(() => {
    return groupedItems.map((group, index) => {
      const itemOptions: ItemOption[] = allAvailableItems.map((item) => {
        const detailsMap = getItemDetailsMap(suppliers, item.id)
        const details: DetailWithSuppliers[] = Array.from(
          detailsMap.values()
        ).map((d) => ({
          ...d,
          suppliers: d.supplierList.sort((a, b) => a.price - b.price),
        }))
        return { ...item, details }
      })

      /*
       * Default selection rules:
       *
       *  - If the ORIGINAL requested detail_id is offered by at least one
       *    supplier, preselect that exact item + detail + cheapest supplier.
       *  - Otherwise, leave the row BLANK. Do not auto-select some other
       *    item/detail/supplier, because the user hasn't asked for it.
       */
      let defaultItemId = ""
      let defaultDetailId = ""
      let defaultSupplierId = ""

      const hasSupplierForOriginalDetail = group.originalItemDetailIds.some(
        (detailId) =>
          suppliers.some((supplier) =>
            supplier.item_details?.some(
              (d) => d.id === detailId && getSupplierItem(d)
            )
          )
      )

      if (hasSupplierForOriginalDetail) {
        const originalAvailable = itemOptions.find(
          (opt) => opt.id === group.itemId
        )
        const originalDetail = originalAvailable?.details.find((d) =>
          group.originalItemDetailIds.includes(d.id)
        )
        if (originalAvailable && originalDetail) {
          defaultItemId = group.itemId
          defaultDetailId = originalDetail.id
          defaultSupplierId = originalDetail.suppliers[0]?.supplierId || ""
        }
      }

      const selectedItem = selectedItemId[index] ?? defaultItemId
      const selectedDetail = selectedDetailId[index] ?? defaultDetailId
      const selectedSupplier = selectedSupplierId[index] ?? defaultSupplierId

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

  const initializedRef = useRef(false)
  useEffect(() => {
    if (initializedRef.current) return
    if (itemsWithOptions.length === 0) return
    initializedRef.current = true

    const inc: Record<number, boolean> = {}
    const qty: Record<number, number> = {}
    const itemId: Record<number, string> = {}
    const detailId: Record<number, string> = {}
    const supplierId: Record<number, string> = {}
    const tax: Record<string, number> = {}
    const payment: Record<string, PaymentMode> = {}
    const status: Record<string, PoStatus> = {}

    for (const supplier of suppliers) {
      tax[supplier.id] = 0
      payment[supplier.id] = "cash"
      status[supplier.id] = "pending"
    }

    for (const item of itemsWithOptions) {
      inc[item.index] = item.hasOriginalSupplier
      qty[item.index] = item.totalQuantity
      itemId[item.index] = item.selectedItem
      detailId[item.index] = item.selectedDetail
      supplierId[item.index] = item.selectedSupplier
    }

    setIncluded(inc)
    setQuantities(qty)
    setSelectedItemId(itemId)
    setSelectedDetailId(detailId)
    setSelectedSupplierId(supplierId)
    setTaxes(tax)
    setPaymentModes(payment)
    setPoStatuses(status)
  }, [itemsWithOptions, suppliers])

  const getQuantity = useCallback(
    (index: number): number => {
      const q = quantities[index]
      if (typeof q === "number" && !Number.isNaN(q)) return q
      return groupedItems[index]?.totalQuantity ?? 0
    },
    [quantities, groupedItems]
  )

  // ── Handlers ──
  function handleToggle(index: number) {
    if (!included[index] && rejectedItems[index]) {
      const newRejected = { ...rejectedItems }
      delete newRejected[index]
      setRejectedItems(newRejected)
    }
    setIncluded((prev) => ({ ...prev, [index]: !prev[index] }))
  }

  function handleQuantityChange(index: number, value: string) {
    if (value === "") {
      setQuantities((prev) => ({ ...prev, [index]: 0 }))
      return
    }
    const num = parseFloat(value)
    if (Number.isNaN(num) || num < 0) {
      setQuantities((prev) => ({ ...prev, [index]: 0 }))
    } else {
      setQuantities((prev) => ({ ...prev, [index]: num }))
    }
  }

  function handleItemChange(index: number, newItemId: string) {
    setSelectedItemId((prev) => ({ ...prev, [index]: newItemId }))
    const item = itemsWithOptions[index]?.itemOptions.find(
      (opt) => opt.id === newItemId
    )
    if (item && item.details.length > 0) {
      const firstDetail = item.details[0]
      setSelectedDetailId((prev) => ({ ...prev, [index]: firstDetail.id }))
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

  // ── PO status / attach ──
  function handleStatusChange(supplierId: string, value: PoStatus) {
    setPoStatuses((prev) => ({ ...prev, [supplierId]: value }))
  }

  function openAttachDialog(supplierId: string) {
    setAttachDialogSupplierId(supplierId)
  }

  function handleAttach(supplierId: string, po: PurchaseOrder) {
    setAttachedPos((prev) => ({ ...prev, [supplierId]: po }))

    if (po.status === "draft" || po.status === "pending") {
      setPoStatuses((prev) => ({ ...prev, [supplierId]: po.status }))
    }

    const poTax = Number(
      (po as unknown as { tax_percentage?: number | string }).tax_percentage ??
        0
    )
    setTaxes((prev) => ({ ...prev, [supplierId]: poTax }))

    const poPayment = (po as unknown as { mode_of_payment?: string })
      .mode_of_payment
    if (poPayment === "cash" || poPayment === "credit" || poPayment === "cod") {
      setPaymentModes((prev) => ({ ...prev, [supplierId]: poPayment }))
    }

    const poDue = (po as unknown as { due_date?: string | null }).due_date
    if (poDue) {
      setPoDueDates((prev) => ({
        ...prev,
        [supplierId]: toInputDate(poDue),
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

  // ── Helpers ──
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
    const groups: Record<string, SupplierGroup> = {}

    for (let i = 0; i < groupedItems.length; i++) {
      const item = groupedItems[i]
      if (!included[i]) continue

      const supplierId = selectedSupplierId[i]
      if (!supplierId) continue

      const supplier = suppliers.find((s) => s.id === supplierId)
      if (!supplier) continue

      const quantity = getQuantity(i)
      if (quantity <= 0) continue

      const detailId = selectedDetailId[i] || ""
      const detail = getCurrentDetail(i)
      const price = getPrice(i)
      const total = price * quantity
      const itemKey = `${supplierId}:${detailId}`

      if (!groups[supplierId]) {
        groups[supplierId] = { supplier, items: [], subtotal: 0 }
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
    getQuantity,
    groupedItems,
    included,
    selectedDetailId,
    selectedSupplierId,
    suppliers,
  ])

  useEffect(() => {
    setPoDueDates((prev) => {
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

  function handleDueDateChange(supplierId: string, value: string) {
    setPoDueDates((prev) => ({ ...prev, [supplierId]: value }))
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

  function handlePaymentModeChange(supplierId: string, value: PaymentMode) {
    setPaymentModes((prev) => ({ ...prev, [supplierId]: value }))
  }

  // ── Build payload ──
  function buildPayload(): ConvertoToPORequest {
    const purchaseOrdersPayload: ConvertoToPORequest["purchase_orders"] = []
    const allRejectedItems: { request_item_id: number; reason: string }[] = []

    for (const [supplierId, group] of Object.entries(supplierGroups)) {
      const purchaseItems: ConvertoToPORequest["purchase_orders"][0]["purchase_items"] =
        []
      let orderSubtotal = 0

      for (const item of group.items) {
        // Even split of the row quantity across its request_item_ids
        // (remainder lands on the last one).
        const count = item.requestItemIds.length
        const qtyPerItem = count > 0 ? item.quantity / count : 0

        for (let i = 0; i < count; i++) {
          const qty =
            i === count - 1
              ? item.quantity - qtyPerItem * (count - 1)
              : qtyPerItem
          const total = qty * item.unitPrice

          purchaseItems.push({
            request_item_id: item.requestItemIds[i],
            item_detail_id: item.itemDetailId,
            quantity: qty,
            unit_price: item.unitPrice,
            total,
          })
        }

        orderSubtotal += item.total
      }

      const taxPercentage = taxes[supplierId] ?? 0
      const taxAmount = orderSubtotal * (taxPercentage / 100)
      const total = orderSubtotal + taxAmount

      purchaseOrdersPayload.push({
        id: attachedPos[supplierId]?.id ?? null,
        supplier_id: supplierId,
        status: poStatuses[supplierId] ?? "pending",
        sub_total: orderSubtotal,
        total,
        mode_of_payment: paymentModes[supplierId] ?? "cash",
        due_date:
          poDueDates[supplierId] ||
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
      purchase_orders: purchaseOrdersPayload,
      rejected_items: allRejectedItems,
    }
  }

  async function handleSubmit() {
    try {
      const payload = buildPayload()

      console.log(payload)
      const response = await convertToPO(payload)

      const processedIds = new Set<number>()

      payload.purchase_orders.forEach((order) => {
        order.purchase_items.forEach((item) => {
          processedIds.add(item.request_item_id)
        })
      })

      payload.rejected_items.forEach((item) => {
        processedIds.add(item.request_item_id)
      })

      setReq((prev) => ({
        ...prev,
        request_items: prev.request_items?.filter(
          (ri) => !processedIds.has(ri.id)
        ),
      }))

      setIncluded({})
      setQuantities({})
      setSelectedItemId({})
      setSelectedDetailId({})
      setSelectedSupplierId({})
      setRejectedItems({})
      setAttachedPos({})
      setRejectDialogOpen(null)
      setRejectReason("")

      toast.success(response?.message)
      console.log(response)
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

  // ── Split preview into new vs attached ──
  const newPoEntries = Object.entries(supplierGroups).filter(
    ([supplierId]) => !attachedPos[supplierId]
  )
  const attachedPoEntries = Object.entries(supplierGroups).filter(
    ([supplierId]) => !!attachedPos[supplierId]
  )
  const newPoCount = newPoEntries.length
  const attachedPoCount = attachedPoEntries.length

  // ── Reusable card renderer for a single supplier group ──
  function renderPreviewCard([supplierId, group]: [string, SupplierGroup]) {
    const taxPercentage = taxes[supplierId] ?? 0
    const paymentMode = paymentModes[supplierId] ?? "cash"
    const status = poStatuses[supplierId] ?? "pending"
    const attachedPo = attachedPos[supplierId]
    const isLocked = !!attachedPo

    const newTaxAmount = group.subtotal * (taxPercentage / 100)
    const newTotal = group.subtotal + newTaxAmount

    const existingSubtotal = attachedPo
      ? Number(
          (attachedPo as unknown as { sub_total?: number | string })
            .sub_total ?? 0
        )
      : 0
    const existingTaxRate = attachedPo
      ? Number(
          (attachedPo as unknown as { tax_percentage?: number | string })
            .tax_percentage ?? taxPercentage
        )
      : taxPercentage
    const combinedSubtotal = existingSubtotal + group.subtotal
    const combinedTaxAmount = combinedSubtotal * (existingTaxRate / 100)
    const combinedTotal = combinedSubtotal + combinedTaxAmount

    return (
      <Card key={supplierId} className="border-primary/10">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Truck className="h-4 w-4 text-primary" />
              {group.supplier.name}
            </CardTitle>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={status}
                onValueChange={(val) =>
                  handleStatusChange(supplierId, val as PoStatus)
                }
                disabled={isLocked}
              >
                <SelectTrigger className="h-8 w-28">
                  <span className="capitalize">{status}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>

              {attachedPo ? (
                <div className="flex items-center gap-1.5">
                  <Badge
                    variant="outline"
                    className="gap-1 border-blue-400 text-blue-600 dark:text-blue-400"
                  >
                    <Link2 className="h-3 w-3" />
                    Attached: {attachedPo.po_number}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => detachPo(supplierId)}
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-red-500"
                    title="Detach"
                  >
                    <Unlink className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openAttachDialog(supplierId)}
                  className="h-8 gap-1"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Attach to PO
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLocked && (
            <>
              <div className="flex items-start gap-2 rounded-md border border-blue-200 bg-blue-50/60 px-3 py-2 text-xs text-blue-800 dark:border-blue-900 dark:bg-blue-950/20 dark:text-blue-300">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Attaching to <strong>{attachedPo?.po_number}</strong>.
                  Existing PO settings (tax, payment, due date) are locked. Only
                  the new line items below will be added.
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-md border bg-muted/30 p-3 text-sm sm:grid-cols-3">
                <div className="flex flex-col">
                  <span className="text-xs text-muted-foreground">
                    Due Date
                  </span>
                  <span className="font-medium">
                    {poDueDates[supplierId] || "—"}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs text-muted-foreground">
                    Payment Method
                  </span>
                  <span className="font-medium capitalize">
                    {paymentMode.replace("_", " ")}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs text-muted-foreground">
                    Tax Rate
                  </span>
                  <span className="font-medium">{existingTaxRate}%</span>
                </div>
              </div>
            </>
          )}

          <div className="overflow-x-auto">
            {isLocked && (
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                New items to add:
              </p>
            )}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.items.map((item) => (
                  <TableRow key={item.key}>
                    <TableCell className="font-medium">
                      {item.itemName}
                    </TableCell>
                    <TableCell className="max-w-xs wrap-break-word">
                      {item.description || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatNumber(item.quantity)}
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

          {isLocked ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1 rounded-md border bg-muted/20 p-3">
                <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Existing PO
                </p>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-medium">
                    ₱{existingSubtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Tax ({existingTaxRate}%):
                  </span>
                  <span className="font-medium">
                    ₱{(existingSubtotal * (existingTaxRate / 100)).toFixed(2)}
                  </span>
                </div>
                <Separator className="my-1" />
                <div className="flex justify-between text-sm font-semibold">
                  <span>Current Total:</span>
                  <span>
                    ₱
                    {(
                      existingSubtotal +
                      existingSubtotal * (existingTaxRate / 100)
                    ).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="space-y-1 rounded-md border border-blue-200 bg-blue-50/40 p-3 dark:border-blue-900 dark:bg-blue-950/20">
                <p className="mb-2 text-xs font-semibold tracking-wide text-blue-700 uppercase dark:text-blue-300">
                  After Update
                </p>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Existing Subtotal:
                  </span>
                  <span className="font-medium">
                    ₱{existingSubtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">+ New Items:</span>
                  <span className="font-medium">
                    ₱{group.subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Combined Subtotal:
                  </span>
                  <span className="font-medium">
                    ₱{combinedSubtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Tax ({existingTaxRate}%):
                  </span>
                  <span className="font-medium">
                    ₱{combinedTaxAmount.toFixed(2)}
                  </span>
                </div>
                <Separator className="my-1" />
                <div className="flex justify-between text-base font-bold">
                  <span>Combined Total:</span>
                  <span>₱{combinedTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="flex items-center gap-2">
                <Label
                  htmlFor={`due-date-${supplierId}`}
                  className="text-sm whitespace-nowrap"
                >
                  Due Date
                </Label>
                <Input
                  id={`due-date-${supplierId}`}
                  type="date"
                  value={poDueDates[supplierId] || ""}
                  onChange={(e) =>
                    handleDueDateChange(supplierId, e.target.value)
                  }
                  className="h-8 w-36"
                />
              </div>
              <div className="flex items-center gap-2">
                <Label
                  htmlFor={`tax-${supplierId}`}
                  className="text-sm whitespace-nowrap"
                >
                  Tax %
                </Label>
                <Input
                  id={`tax-${supplierId}`}
                  type="number"
                  min={0}
                  max={100}
                  value={taxPercentage}
                  onChange={(e) => handleTaxChange(supplierId, e.target.value)}
                  className="h-8 w-20"
                />
              </div>
              <div className="flex items-center gap-2">
                <Label
                  htmlFor={`payment-${supplierId}`}
                  className="text-sm whitespace-nowrap"
                >
                  Payment
                </Label>
                <Select
                  value={paymentMode}
                  onValueChange={(val) =>
                    handlePaymentModeChange(supplierId, val as PaymentMode)
                  }
                >
                  <SelectTrigger className="h-8 w-32">
                    <span className="capitalize">
                      {paymentMode.replace("_", " ")}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="credit">Credit</SelectItem>
                    <SelectItem value="cod">COD</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col items-end space-y-1">
                <div className="flex w-full justify-between gap-6 text-sm">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-medium">
                    ₱{group.subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex w-full justify-between gap-6 text-sm">
                  <span className="text-muted-foreground">
                    Tax ({taxPercentage}%):
                  </span>
                  <span className="font-medium">
                    ₱{newTaxAmount.toFixed(2)}
                  </span>
                </div>
                <Separator className="my-1" />
                <div className="flex w-full justify-between gap-6 text-base font-bold">
                  <span>Total:</span>
                  <span>₱{newTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  if ((req.request_items?.length ?? 0) <= 0) {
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
          Request items are empty.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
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

      <div className="w-full overflow-x-auto rounded-md border">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-12.5">Include</TableHead>
              <TableHead>Requested Item</TableHead>
              <TableHead className="min-w-80">Requested Description</TableHead>
              <TableHead className="text-center">Stock</TableHead>
              <TableHead className="text-center">Requested Qty</TableHead>
              <TableHead className="text-center">Remaining</TableHead>
              <TableHead className="text-center">Quantity</TableHead>
              <TableHead>Purchase Item</TableHead>
              <TableHead>Purchase Description</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">Subtotal</TableHead>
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
              const quantity = getQuantity(idx)
              const subtotal = price * quantity
              const hasNoSupplierForRequested = !item.hasOriginalSupplier
              const isDisabled = !isIncluded || isRejected

              const currentItemId = item.selectedItem

              /*
               * Hide any item that's already selected on ANOTHER row.
               */
              const currentItemOptions = item.itemOptions.filter(
                (opt) => !isItemTakenByOtherRow(opt.id, idx)
              )
              const currentItemName =
                item.itemOptions.find((opt) => opt.id === currentItemId)
                  ?.name || "Select item"
              const detailsForItem =
                item.itemOptions.find((opt) => opt.id === currentItemId)
                  ?.details || []
              const currentDetailId = item.selectedDetail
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

                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <span>{item.itemName}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {item.unit}
                    </div>
                    {hasNoSupplierForRequested && (
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className="border-red-400 bg-red-50 text-red-600 dark:bg-red-950/20"
                        >
                          <AlertCircle className="mr-1 h-3 w-3" />
                          No supplier for this item
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 gap-1 px-2 text-xs"
                          onClick={() => setAddSupplierIndex(idx)}
                        >
                          <PlusCircle className="h-3 w-3" />
                          Add Supplier
                        </Button>
                      </div>
                    )}
                    {isRejected && (
                      <div className="mt-2 text-xs text-red-600 dark:text-red-400">
                        <span className="font-semibold">Rejected:</span>{" "}
                        {rejectionReason}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="wrap-break-word whitespace-normal">
                    <div className="wrap-break-word">
                      {originalDescription || "—"}
                    </div>
                  </TableCell>

                  <TableCell className="text-center">
                    <span className="text-sm text-muted-foreground">
                      {formatNumber(detail?.stock)}
                    </span>
                  </TableCell>

                  <TableCell className="text-center">
                    <span className="text-sm text-muted-foreground">
                      {formatNumber(item.originalQuantity)}
                    </span>
                  </TableCell>

                  <TableCell className="text-center">
                    <span className="text-sm font-medium">
                      {formatNumber(item.totalQuantity)}
                    </span>
                  </TableCell>

                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Input
                        type="number"
                        min={1}
                        step="1"
                        value={quantities[idx] ?? item.totalQuantity}
                        onChange={(e) =>
                          handleQuantityChange(idx, e.target.value)
                        }
                        disabled={isRejected}
                        className="h-8 w-20 text-center"
                      />
                    </div>
                  </TableCell>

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

                  <TableCell className="max-w-xs wrap-break-word">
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

                  <TableCell>
                    {supplierOptions.length > 0 ? (
                      <Select
                        value={item.selectedSupplier}
                        onValueChange={(val) =>
                          handleSupplierChange(idx, val as string)
                        }
                        disabled={isDisabled || !currentDetailId}
                      >
                        <SelectTrigger className="w-40">
                          <span className="truncate">
                            {item.selectedSupplier
                              ? suppliers.find(
                                  (s) => s.id === item.selectedSupplier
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

      {/* ─── Add Supplier Dialog ─── */}
      {addSupplierIndex !== null && itemsWithOptions[addSupplierIndex] && (
        <AddSupplierDialog
          open={addSupplierIndex !== null}
          onOpenChange={(open) => {
            if (!open) setAddSupplierIndex(null)
          }}
          itemName={itemsWithOptions[addSupplierIndex].itemName}
          itemOptions={itemsWithOptions[addSupplierIndex].itemOptions.filter(
            (opt) => !isItemTakenByOtherRow(opt.id, addSupplierIndex)
          )}
          suppliers={suppliers}
          initial={{
            itemId: itemsWithOptions[addSupplierIndex].selectedItem,
            detailId: itemsWithOptions[addSupplierIndex].selectedDetail,
            supplierId: itemsWithOptions[addSupplierIndex].selectedSupplier,
          }}
          onConfirm={(itemId, detailId, supplierId) => {
            const idx = addSupplierIndex
            setSelectedItemId((prev) => ({ ...prev, [idx]: itemId }))
            setSelectedDetailId((prev) => ({ ...prev, [idx]: detailId }))
            setSelectedSupplierId((prev) => ({ ...prev, [idx]: supplierId }))
            setIncluded((prev) => ({ ...prev, [idx]: true }))
            setAddSupplierIndex(null)
          }}
        />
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

      {/* ─── NEW PURCHASE ORDERS ─── */}
      {newPoCount > 0 && (
        <>
          <Separator />
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
              <PlusCircle className="h-5 w-5 text-primary" />
              New Purchase Orders
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({newPoCount} PO{newPoCount > 1 ? "s" : ""} to be created)
              </span>
            </h3>

            <div className="space-y-4">
              {newPoEntries.map(renderPreviewCard)}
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
              {attachedPoEntries.map(renderPreviewCard)}
            </div>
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
          Submit
        </Button>
      </div>
    </div>
  )
}
