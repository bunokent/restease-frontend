import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  Info,
  Link2,
  PlusCircle,
  XCircle,
} from "lucide-react"
import { useRevalidator } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { convertToPO } from "@/services/purchasing.service.ts"
import { quantityError } from "@/lib/quantity"
import type {
  ItemDetail,
  ItemOption,
  PaymentMethod,
  PaymentTerms,
  PoStatus,
  PurchaseOrder,
  Request,
  Supplier,
  SupplierItem,
  GroupedItem,
  SupplierGroup,
  ConvertoToPORequest,
} from "@/types/purchasing.type"
import AttachPODialog from "./AttachPODialog"
import ConvertToPOTable from "./ConvertToPOTable"
import ConvertToPOAttachedCard from "./ConvertToPOAttachedCard"
import ConvertToPOUnattachedCard from "./ConvertToPOUnattachedCard"

interface ConvertToPoProps {
  request: Request
  suppliers: Supplier[]
}

function toInputDate(value: string | Date | null | undefined): string {
  if (!value) return ""
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return adjusted.toISOString().split("T")[0]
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
  const dates = items.flatMap((item) =>
    item.requestItemIds
      .map((id) => request.request_items?.find((ri) => ri.id === id)?.needed_at)
      .filter((date): date is string => Boolean(date))
  )
  if (!dates.length) return toInputDate(new Date())
  const earliest = dates.reduce((first, current) =>
    new Date(current).getTime() < new Date(first).getTime() ? current : first
  )
  return toInputDate(earliest)
}

function extractRequestItems(request: Request): GroupedItem[] {
  const map = new Map<string, GroupedItem>()
  for (const requestItem of request.request_items || []) {
    const detail = requestItem.item_detail
    const item = detail?.item
    if (!detail || !item) continue
    const existing = map.get(requestItem.item_detail_id)
    const remaining = Number(
      requestItem.remaining_quantity ?? requestItem.quantity ?? 0
    )
    const original = Number(requestItem.quantity ?? 0)
    if (existing) {
      existing.totalQuantity += remaining
      existing.originalQuantity += original
      existing.requestNumbers.push(request.request_number)
      existing.requestItemIds.push(requestItem.id)
      existing.originalItemDetailIds.push(requestItem.item_detail_id)
      if (detail.description)
        existing.originalDescriptions.push(detail.description)
    } else {
      map.set(requestItem.item_detail_id, {
        itemId: item.id,
        itemName: item.name,
        unit: item.unit,
        totalQuantity: remaining,
        originalQuantity: original,
        requestNumbers: [request.request_number],
        requestItemIds: [requestItem.id],
        originalItemDetailIds: [requestItem.item_detail_id],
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
  for (const supplier of suppliers)
    for (const detail of supplier.item_details || []) {
      const supplierItem = getSupplierItem(detail)
      if (detail.item_id !== itemId || !supplierItem) continue
      const current = map.get(detail.id)
      if (current)
        current.supplierList.push({
          supplierId: supplier.id,
          price: Number(supplierItem.price),
        })
      else
        map.set(detail.id, {
          ...detail,
          supplierList: [
            { supplierId: supplier.id, price: Number(supplierItem.price) },
          ],
        })
    }
  return map
}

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
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setItemId(initial.itemId)
      setDetailId(initial.detailId)
      setSupplierId(initial.supplierId)
    }
  }, [open, initial.itemId, initial.detailId, initial.supplierId])
  const details =
    itemOptions.find((option) => option.id === itemId)?.details || []
  const supplierOptions =
    details.find((detail) => detail.id === detailId)?.suppliers || []
  function changeItem(id: string) {
    setItemId(id)
    const item = itemOptions.find((option) => option.id === id)
    const detail = item?.details[0]
    setDetailId(detail?.id || "")
    setSupplierId(detail?.suppliers[0]?.supplierId || "")
  }
  function changeDetail(id: string) {
    setDetailId(id)
    setSupplierId(
      details.find((detail) => detail.id === id)?.suppliers[0]?.supplierId || ""
    )
  }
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
            <Select value={itemId} onValueChange={(value) => changeItem(value ?? "")}>
              <SelectTrigger className="w-full">
                <span className="truncate">
                  {itemOptions.find((option) => option.id === itemId)?.name ||
                    "Select item"}
                </span>
              </SelectTrigger>
              <SelectContent>
                {itemOptions.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Purchase Description</Label>
            {details.length ? (
              <Select value={detailId} onValueChange={(value) => changeDetail(value ?? "")}>
                <SelectTrigger className="w-full">
                  <span className="truncate">
                    {details.find((detail) => detail.id === detailId)
                      ?.description || "Select description"}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  {details.map((detail) => (
                    <SelectItem key={detail.id} value={detail.id}>
                      <span className="truncate">{detail.description}</span>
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
            {supplierOptions.length ? (
              <Select
                value={supplierId}
                onValueChange={(value) => setSupplierId(value ?? "")}
              >
                <SelectTrigger className="w-full">
                  <span className="truncate">
                    {supplierId
                      ? suppliers.find((supplier) => supplier.id === supplierId)
                          ?.name
                      : "Select supplier"}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  {supplierOptions.map((option) => (
                    <SelectItem
                      key={option.supplierId}
                      value={option.supplierId}
                    >
                      {
                        suppliers.find(
                          (supplier) => supplier.id === option.supplierId
                        )?.name
                      }{" "}
                      (₱{option.price.toFixed(2)})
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
            disabled={!itemId || !detailId || !supplierId}
          >
            Add Supplier
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ConvertToPoForm({ request, suppliers }: ConvertToPoProps) {
  const revalidator = useRevalidator()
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
  const [rejectedItems, setRejectedItems] = useState<
    Record<number, { supplierId: string; reason: string }>
  >({})
  const [rejectDialogOpen, setRejectDialogOpen] = useState<number | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [attachDialogSupplierId, setAttachDialogSupplierId] = useState<
    string | null
  >(null)
  const [addSupplierIndex, setAddSupplierIndex] = useState<number | null>(null)
  // Tracks WHICH request object we've already seeded row state from. We
  // compare against the `request` prop itself (see seeding effect below).
  const initializedRef = useRef<Request | null>(null)

  // Read the request prop directly. Do NOT mirror it into state — doing so
  // introduces a render lag where `itemsWithOptions` (and therefore the
  // `hasOriginalSupplier` check) is computed from a mix of stale request data
  // and fresh supplier data. That mismatch is what caused items with no
  // supplier to be auto-included after a revalidate.
  const groupedItems = useMemo(() => extractRequestItems(request), [request])
  const allAvailableItems = useMemo(
    () =>
      suppliers
        .flatMap((supplier) => supplier.item_details || [])
        .map((detail) => detail.item)
        .filter((item): item is NonNullable<typeof item> => item !== undefined)
        .reduce(
          (items, item) =>
            items.some((entry) => entry.id === item.id)
              ? items
              : [...items, item],
          [] as { id: string; name: string; unit: string }[]
        ),
    [suppliers]
  )
  const itemIdOwners = useMemo(() => {
    const map = new Map<string, number[]>()
    for (const key of Object.keys(selectedItemId)) {
      const index = Number(key)
      const id = selectedItemId[index]
      if (id) map.set(id, [...(map.get(id) || []), index])
    }
    return map
  }, [selectedItemId])
  const isItemTakenByOtherRow = useCallback(
    (itemId: string, currentIdx: number) =>
      (itemIdOwners.get(itemId) || []).some((owner) => owner !== currentIdx),
    [itemIdOwners]
  )
  const itemsWithOptions = useMemo(
    () =>
      groupedItems.map((group, index) => {
        const itemOptions: ItemOption[] = allAvailableItems.map((item) => {
          const details = Array.from(
            getItemDetailsMap(suppliers, item.id).values()
          ).map((detail) => ({
            ...detail,
            suppliers: detail.supplierList.sort((a, b) => a.price - b.price),
          }))
          return { ...item, details }
        })
        const hasOriginalSupplier = group.originalItemDetailIds.some((id) =>
          suppliers.some((supplier) =>
            supplier.item_details?.some(
              (detail) => detail.id === id && getSupplierItem(detail)
            )
          )
        )
        const original = itemOptions.find(
          (option) => option.id === group.itemId
        )
        const originalDetail = original?.details.find((detail) =>
          group.originalItemDetailIds.includes(detail.id)
        )
        const defaultItem =
          hasOriginalSupplier && original && originalDetail ? group.itemId : ""
        const defaultDetail =
          hasOriginalSupplier && originalDetail ? originalDetail.id : ""
        const defaultSupplier =
          hasOriginalSupplier && originalDetail
            ? originalDetail.suppliers[0]?.supplierId || ""
            : ""
        const selectedItem = selectedItemId[index] ?? defaultItem
        const selectedDetail = selectedDetailId[index] ?? defaultDetail
        const selectedSupplier = selectedSupplierId[index] ?? defaultSupplier
        return {
          ...group,
          index,
          itemOptions,
          selectedItem,
          selectedDetail,
          selectedSupplier,
          details:
            itemOptions.find((option) => option.id === selectedItem)?.details ||
            [],
          supplierOptions:
            itemOptions
              .find((option) => option.id === selectedItem)
              ?.details.find((detail) => detail.id === selectedDetail)
              ?.suppliers || [],
          hasOriginalSupplier,
        }
      }),
    [
      groupedItems,
      allAvailableItems,
      suppliers,
      selectedItemId,
      selectedDetailId,
      selectedSupplierId,
    ]
  )

  // Display-only sorted view: by item name, then by selected item
  // description. `item.index` still points at the original position, so all
  // state lookups (`itemsWithOptions[index]`, handlers, etc.) stay correct.
  const sortedItemsWithOptions = useMemo(
    () =>
      [...itemsWithOptions].sort((a, b) => {
        const byName = (a.itemName ?? "").localeCompare(b.itemName ?? "")
        if (byName !== 0) return byName
        const aDesc =
          a.itemOptions
            .find((o) => o.id === a.selectedItem)
            ?.details.find((d) => d.id === a.selectedDetail)?.description ?? ""
        const bDesc =
          b.itemOptions
            .find((o) => o.id === b.selectedItem)
            ?.details.find((d) => d.id === b.selectedDetail)?.description ?? ""
        return aDesc.localeCompare(bDesc)
      }),
    [itemsWithOptions]
  )

  useEffect(() => {
    // Only re-seed when we get a NEW request object. This lets a revalidate
    // wipe user edits and start fresh, without clobbering them on every
    // suppliers refresh or re-render.
    if (initializedRef.current === request) return
    if (!itemsWithOptions.length) return
    initializedRef.current = request
    const inc: Record<number, boolean> = {}
    const qty: Record<number, number> = {}
    const item: Record<number, string> = {}
    const detail: Record<number, string> = {}
    const supplier: Record<number, string> = {}
    const tax: Record<string, number> = {}
    const payment: Record<string, PaymentMethod> = {}
    const terms: Record<string, PaymentTerms> = {}
    const status: Record<string, PoStatus> = {}
    const shipping: Record<string, number> = {}
    for (const entry of suppliers) {
      tax[entry.id] = 0
      payment[entry.id] = "cash"
      terms[entry.id] = "on_purchase"
      shipping[entry.id] = 0
      status[entry.id] = "pending"
    }
    for (const entry of itemsWithOptions) {
      inc[entry.index] = entry.hasOriginalSupplier
      qty[entry.index] = entry.totalQuantity
      item[entry.index] = entry.selectedItem
      detail[entry.index] = entry.selectedDetail
      supplier[entry.index] = entry.selectedSupplier
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIncluded(inc)
    setQuantities(qty)
    setSelectedItemId(item)
    setSelectedDetailId(detail)
    setSelectedSupplierId(supplier)
    setTaxes(tax)
    setPaymentMethods(payment)
    setPaymentTerms(terms)
    setShippingCharges(shipping)
    setPoStatuses(status)
  }, [itemsWithOptions, request, suppliers])
  const getQuantity = useCallback(
    (index: number) =>
      quantities[index] ?? groupedItems[index]?.totalQuantity ?? 0,
    [quantities, groupedItems]
  )
  function handleToggle(index: number) {
    if (!included[index] && rejectedItems[index]) {
      const next = { ...rejectedItems }
      delete next[index]
      setRejectedItems(next)
    }
    setIncluded((previous) => ({ ...previous, [index]: !previous[index] }))
  }
  function handleQuantityChange(index: number, value: string) {
    const number = value === "" ? 0 : parseFloat(value)
    setQuantities((previous) => ({
      ...previous,
      [index]: Number.isNaN(number) || number < 0 ? 0 : number,
    }))
  }
  function handleItemChange(index: number, itemId: string) {
    setSelectedItemId((previous) => ({ ...previous, [index]: itemId }))
    const item = itemsWithOptions[index]?.itemOptions.find(
      (option) => option.id === itemId
    )
    const detail = item?.details[0]
    setSelectedDetailId((previous) => ({
      ...previous,
      [index]: detail?.id || "",
    }))
    setSelectedSupplierId((previous) => ({
      ...previous,
      [index]: detail?.suppliers[0]?.supplierId || "",
    }))
  }
  function handleDetailChange(index: number, detailId: string | null) {
    const id = detailId || ""
    setSelectedDetailId((previous) => ({ ...previous, [index]: id }))
    const detail = itemsWithOptions[index]?.details.find(
      (entry) => entry.id === id
    )
    setSelectedSupplierId((previous) => ({
      ...previous,
      [index]: detail?.suppliers[0]?.supplierId || "",
    }))
  }
  function getCurrentSupplier(index: number) {
    return suppliers.find(
      (supplier) => supplier.id === selectedSupplierId[index]
    )
  }
  const getCurrentDetail = useCallback(
    (index: number) =>
      suppliers
        .flatMap((supplier) => supplier.item_details || [])
        .find((detail) => detail.id === selectedDetailId[index]),
    [selectedDetailId, suppliers]
  )
  const getPrice = useCallback(
    (index: number) =>
      itemsWithOptions[index]?.details
        .find((detail) => detail.id === selectedDetailId[index])
        ?.suppliers.find(
          (supplier) => supplier.supplierId === selectedSupplierId[index]
        )?.price || 0,
    [itemsWithOptions, selectedDetailId, selectedSupplierId]
  )
  function openRejectDialog(index: number) {
    setRejectDialogOpen(index)
    setRejectReason("")
  }
  function confirmReject(index: number) {
    if (!rejectReason.trim()) {
      alert("Please provide a reason for rejection.")
      return
    }
    setRejectedItems((previous) => ({
      ...previous,
      [index]: {
        supplierId: selectedSupplierId[index] || "",
        reason: rejectReason.trim(),
      },
    }))
    setIncluded((previous) => ({ ...previous, [index]: false }))
    setRejectDialogOpen(null)
    setRejectReason("")
  }
  function undoReject(index: number) {
    const next = { ...rejectedItems }
    delete next[index]
    setRejectedItems(next)
    if (itemsWithOptions[index]?.hasOriginalSupplier)
      setIncluded((previous) => ({ ...previous, [index]: true }))
  }
  const supplierGroups = useMemo(() => {
    const groups: Record<string, SupplierGroup> = {}
    groupedItems.forEach((item, index) => {
      if (!included[index] || !selectedSupplierId[index]) return
      const supplier = suppliers.find(
        (entry) => entry.id === selectedSupplierId[index]
      )
      const quantity = getQuantity(index)
      if (!supplier || quantity <= 0) return
      const detailId = selectedDetailId[index] || ""
      const detail = getCurrentDetail(index)
      const price = getPrice(index)
      const key = `${supplier.id}:${detailId}`
      if (!groups[supplier.id])
        groups[supplier.id] = { supplier, items: [], subtotal: 0 }
      const line = groups[supplier.id].items.find((entry) => entry.key === key)
      if (line) {
        line.quantity += quantity
        line.total += price * quantity
        line.requestItemIds = [
          ...new Set([...line.requestItemIds, ...item.requestItemIds]),
        ]
        line.requestNumbers = [
          ...new Set([...line.requestNumbers, ...item.requestNumbers]),
        ]
      } else
        groups[supplier.id].items.push({
          key,
          itemId: item.itemId,
          itemName: detail?.item?.name || item.itemName,
          description: detail?.description || "",
          quantity,
          unitPrice: price,
          total: price * quantity,
          requestItemIds: [...item.requestItemIds],
          requestNumbers: [...item.requestNumbers],
          itemDetailId: detailId,
        })
      groups[supplier.id].subtotal += price * quantity
    })
    return groups
  }, [
    groupedItems,
    included,
    selectedSupplierId,
    selectedDetailId,
    suppliers,
    getQuantity,
    getCurrentDetail,
    getPrice,
  ])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPoNeededDates((previous) => {
      const next = { ...previous }
      for (const supplierId of Object.keys(supplierGroups))
        if (!next[supplierId])
          next[supplierId] = getMostNeededDateForItems(
            groupedItems.filter(
              (_, index) =>
                included[index] && selectedSupplierId[index] === supplierId
            ),
            request
          )
      for (const supplierId of Object.keys(previous))
        if (!supplierGroups[supplierId]) delete next[supplierId]
      return JSON.stringify(next) === JSON.stringify(previous) ? previous : next
    })
  }, [groupedItems, included, request, selectedSupplierId, supplierGroups])
  function handleAttach(supplierId: string, po: PurchaseOrder) {
    setAttachedPos((previous) => ({ ...previous, [supplierId]: po }))
    if (po.status === "draft" || po.status === "pending")
      setPoStatuses((previous) => ({
        ...previous,
        [supplierId]: po.status as PoStatus,
      }))
    setTaxes((previous) => ({
      ...previous,
      [supplierId]: Number(
        (po as unknown as { tax_percentage?: number | string })
          .tax_percentage ?? 0
      ),
    }))
    const payment = po.payment_method
    if (payment === "cash" || payment === "cheque")
      setPaymentMethods((previous) => ({ ...previous, [supplierId]: payment }))
    const terms = po.payment_terms
    if (terms === "on_purchase" || terms === "net_15")
      setPaymentTerms((previous) => ({ ...previous, [supplierId]: terms }))
    setShippingCharges((previous) => ({
      ...previous,
      [supplierId]: Number(po.shipping_charge ?? 0),
    }))
    const needed = po.needed_at
    if (needed)
      setPoNeededDates((previous) => ({
        ...previous,
        [supplierId]: toInputDate(needed),
      }))
    setAttachDialogSupplierId(null)
  }
  function buildPayload(): ConvertoToPORequest {
    const purchase_orders = Object.entries(supplierGroups).map(
      ([supplierId, group]) => {
        const purchase_items = group.items.flatMap((item) => {
          const count = item.requestItemIds.length
          const each = count ? item.quantity / count : 0
          return item.requestItemIds.map((request_item_id, index) => {
            const quantity =
              index === count - 1 ? item.quantity - each * (count - 1) : each
            return {
              request_item_id,
              item_detail_id: item.itemDetailId,
              quantity,
              unit_price: item.unitPrice,
              total: quantity * item.unitPrice,
            }
          })
        })
        const tax_percentage = taxes[supplierId] ?? 0
        const sub_total = group.subtotal
        const shipping_charge = shippingCharges[supplierId] ?? 0
        return {
          id: attachedPos[supplierId]?.id ?? null,
          supplier_id: supplierId,
          status: poStatuses[supplierId] ?? "pending",
          sub_total,
          total: sub_total + (sub_total * tax_percentage) / 100 + shipping_charge,
          payment_method: paymentMethods[supplierId] ?? "cash",
          payment_terms: paymentTerms[supplierId] ?? "on_purchase",
          shipping_charge,
          needed_at:
            poNeededDates[supplierId] ||
            getMostNeededDateForItems(
              groupedItems.filter(
                (_, index) =>
                  included[index] && selectedSupplierId[index] === supplierId
              ),
              request
            ),
          tax_percentage,
          tax_amount: (sub_total * tax_percentage) / 100,
          purchase_items,
        }
      }
    )
    const rejected_items = Object.entries(rejectedItems).flatMap(
      ([index, data]) =>
        (groupedItems[Number(index)]?.requestItemIds || []).map(
          (request_item_id) => ({ request_item_id, reason: data.reason })
        )
    )
    return { purchase_orders, rejected_items }
  }
  async function handleSubmit() {
    try {
      const payload = buildPayload()

      if (payload.purchase_orders.some((po) => !po.needed_at)) {
        toast.error("Set a Needed At date for every purchase order.")
        return
      }

      if (
        itemsWithOptions.some((item) => {
          const quantity = quantities[item.index] ?? item.totalQuantity
          const selected =
            selectedItemId[item.index] ?? item.selectedItem
          const current = item.itemOptions.find(
            (option) => option.id === selected
          )
          return quantityError(current?.unit ?? item.unit, quantity)
        })
      ) {
        toast.error("Some quantities must be whole numbers for their unit.")
        return
      }

      const response = await convertToPO(payload)

      setIncluded({})
      setQuantities({})
      setSelectedItemId({})
      setSelectedDetailId({})
      setSelectedSupplierId({})
      setRejectedItems({})
      setAttachedPos({})
      setRejectDialogOpen(null)
      setRejectReason("")

      // Re-run the parent loader so `request` and `suppliers` come back fresh.
      // The seeding effect re-runs because it keys off the new `request`
      // object identity — and because we now read `request` directly (no
      // state lag), `hasOriginalSupplier` is computed from matching data.
      revalidator.revalidate()

      toast.success(response?.message)
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response && axiosError.response.status >= 400)
        toast.error((axiosError.response.data as { message?: string }).message)
    }
  }
  if (!(request.request_items?.length ?? 0))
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
  const includedCount = groupedItems.filter(
    (_, index) => included[index]
  ).length
  const rejectedCount = Object.keys(rejectedItems).length
  const excludedCount = groupedItems.length - includedCount - rejectedCount
  const newEntries = Object.entries(supplierGroups).filter(
    ([id]) => !attachedPos[id]
  )
  const attachedEntries = Object.entries(supplierGroups).filter(
    ([id]) => !!attachedPos[id]
  )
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
              Items are auto-included only if the{" "}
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
      <ConvertToPOTable
        itemsWithOptions={sortedItemsWithOptions}
        suppliers={suppliers}
        included={included}
        quantities={quantities}
        rejectedItems={rejectedItems}
        getCurrentSupplier={getCurrentSupplier}
        getCurrentDetail={getCurrentDetail}
        getPrice={getPrice}
        getQuantity={getQuantity}
        isItemTakenByOtherRow={isItemTakenByOtherRow}
        onToggle={handleToggle}
        onQuantityChange={handleQuantityChange}
        onItemChange={handleItemChange}
        onDetailChange={handleDetailChange}
        onSupplierChange={(index, supplierId) =>
          setSelectedSupplierId((previous) => ({
            ...previous,
            [index]: supplierId,
          }))
        }
        onAddSupplier={setAddSupplierIndex}
        onReject={openRejectDialog}
        onUndoReject={undoReject}
      />
      <Dialog
        open={rejectDialogOpen !== null}
        onOpenChange={(open) => !open && setRejectDialogOpen(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Item</DialogTitle>
            <DialogDescription>
              Provide a reason for rejecting this item. This will be recorded
              for audit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="reject-reason">Reason for rejection</Label>
            <Textarea
              id="reject-reason"
              placeholder="e.g., Budget constraints, supplier cannot deliver, etc."
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                rejectDialogOpen !== null && confirmReject(rejectDialogOpen)
              }
            >
              Reject Item
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {addSupplierIndex !== null && (
        <AddSupplierDialog
          open
          itemName={itemsWithOptions[addSupplierIndex].itemName}
          itemOptions={itemsWithOptions[addSupplierIndex].itemOptions.filter(
            (option) => !isItemTakenByOtherRow(option.id, addSupplierIndex)
          )}
          suppliers={suppliers}
          initial={{
            itemId: itemsWithOptions[addSupplierIndex].selectedItem,
            detailId: itemsWithOptions[addSupplierIndex].selectedDetail,
            supplierId: itemsWithOptions[addSupplierIndex].selectedSupplier,
          }}
          onOpenChange={(open) => !open && setAddSupplierIndex(null)}
          onConfirm={(itemId, detailId, supplierId) => {
            setSelectedItemId((previous) => ({
              ...previous,
              [addSupplierIndex]: itemId,
            }))
            setSelectedDetailId((previous) => ({
              ...previous,
              [addSupplierIndex]: detailId,
            }))
            setSelectedSupplierId((previous) => ({
              ...previous,
              [addSupplierIndex]: supplierId,
            }))
            setIncluded((previous) => ({
              ...previous,
              [addSupplierIndex]: true,
            }))
            setAddSupplierIndex(null)
          }}
        />
      )}
      {newEntries.length > 0 && (
        <>
          <Separator />
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
              <PlusCircle className="h-5 w-5 text-primary" />
              New Purchase Orders
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({newEntries.length} PO{newEntries.length > 1 ? "s" : ""} to be
                created)
              </span>
            </h3>
            <div className="space-y-4">
              {newEntries.map(([supplierId, group]) => (
                <ConvertToPOUnattachedCard
                  key={supplierId}
                  supplierId={supplierId}
                  group={group}
                  taxPercentage={taxes[supplierId] ?? 0}
                  paymentMethod={paymentMethods[supplierId] ?? "cash"}
                  paymentTerms={paymentTerms[supplierId] ?? "on_purchase"}
                  neededAt={poNeededDates[supplierId] || ""}
                  shippingCharge={shippingCharges[supplierId] ?? 0}
                  status={poStatuses[supplierId] ?? "pending"}
                  onStatusChange={(value) =>
                    setPoStatuses((previous) => ({
                      ...previous,
                      [supplierId]: value,
                    }))
                  }
                  onNeededAtChange={(value) =>
                    setPoNeededDates((previous) => ({
                      ...previous,
                      [supplierId]: value,
                    }))
                  }
                  onTaxChange={(value) => {
                    const number = parseFloat(value)
                    setTaxes((previous) => ({
                      ...previous,
                      [supplierId]:
                        Number.isNaN(number) || number < 0
                          ? 0
                          : Math.min(number, 100),
                    }))
                  }}
                  onShippingChargeChange={(value) => {
                    const number = parseFloat(value)
                    setShippingCharges((previous) => ({
                      ...previous,
                      [supplierId]:
                        Number.isNaN(number) || number < 0 ? 0 : number,
                    }))
                  }}
                  onPaymentMethodChange={(value) =>
                    setPaymentMethods((previous) => ({
                      ...previous,
                      [supplierId]: value,
                    }))
                  }
                  onPaymentTermsChange={(value) => {
                    setPaymentTerms((previous) => ({
                      ...previous,
                      [supplierId]: value,
                    }))
                    // Pay-on-purchase orders are settled in cash.
                    if (value === "on_purchase") {
                      setPaymentMethods((previous) => ({
                        ...previous,
                        [supplierId]: "cash",
                      }))
                    }
                  }}
                  onAttach={() => setAttachDialogSupplierId(supplierId)}
                />
              ))}
            </div>
          </div>
        </>
      )}
      {attachedEntries.length > 0 && (
        <>
          <Separator />
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
              <Link2 className="h-5 w-5 text-blue-500" />
              Purchase Orders to Attach
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({attachedEntries.length} PO
                {attachedEntries.length > 1 ? "s" : ""} will be updated)
              </span>
            </h3>
            <div className="space-y-4">
              {attachedEntries.map(([supplierId, group]) => (
                <ConvertToPOAttachedCard
                  key={supplierId}
                  supplierId={supplierId}
                  group={group}
                  attachedPo={attachedPos[supplierId]}
                  neededAt={poNeededDates[supplierId] || ""}
                  paymentMethod={paymentMethods[supplierId] ?? "cash"}
                  paymentTerms={paymentTerms[supplierId] ?? "on_purchase"}
                  shippingCharge={shippingCharges[supplierId] ?? 0}
                  taxPercentage={taxes[supplierId] ?? 0}
                  onDetach={() =>
                    setAttachedPos((previous) => {
                      const next = { ...previous }
                      delete next[supplierId]
                      return next
                    })
                  }
                />
              ))}
            </div>
          </div>
        </>
      )}
      <AttachPODialog
        supplier_id={attachDialogSupplierId}
        open={attachDialogSupplierId !== null}
        onOpenChange={(open) => !open && setAttachDialogSupplierId(null)}
        onAttach={(po) =>
          attachDialogSupplierId && handleAttach(attachDialogSupplierId, po)
        }
      />
      <div className="flex justify-end gap-2 border-t pt-4">
        <Button
          className="w-80 cursor-pointer p-5"
          onClick={handleSubmit}
          disabled={
            !Object.keys(supplierGroups).length &&
            !Object.keys(rejectedItems).length
          }
        >
          Submit
        </Button>
      </div>
    </div>
  )
}
