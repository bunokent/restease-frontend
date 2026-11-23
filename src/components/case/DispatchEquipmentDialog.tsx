import * as React from "react"
import { toast } from "sonner"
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
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    AlertTriangle,
    Boxes,
    Loader2,
    Minus,
    PackagePlus,
    Plus,
    Search,
    TrendingUp,
    X,
} from "lucide-react"
import type {
    DelivererOption,
    FixedItemDetail,
    FuneralCaseEquipmentDispatch,
} from "@/types/case.type"
import { dispatchEquipment, fetchDeliverers, fetchFixedItems } from "@/services/case.service"
import { extractApiError } from "@/lib/apiError"
import { cn } from "@/lib/utils"

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    funeralCaseId: string
    caseNumber?: string | null
    /**
     * Equipment already dispatched to this case. Dispatching more is allowed;
     * this is only used to show how much is currently out.
     */
    existingDispatches?: FuneralCaseEquipmentDispatch[]
    onDispatched: (dispatches: FuneralCaseEquipmentDispatch[]) => void
}

const DispatchEquipmentDialog = ({
    open,
    onOpenChange,
    funeralCaseId,
    caseNumber,
    existingDispatches = [],
    onDispatched,
}: Props) => {
    const [items, setItems] = React.useState<FixedItemDetail[]>([])
    const [loadingItems, setLoadingItems] = React.useState(false)
    const [loadError, setLoadError] = React.useState<string | null>(null)
    const [search, setSearch] = React.useState("")
    const [quantities, setQuantities] = React.useState<Record<string, number>>(
        {},
    )
    const [error, setError] = React.useState<string | null>(null)
    const [submitting, setSubmitting] = React.useState(false)

    const [deliverers, setDeliverers] = React.useState<DelivererOption[]>([])
    const [deliverersLoading, setDeliverersLoading] = React.useState(false)
    const [selectedDelivererId, setSelectedDelivererId] = React.useState("")

    /*
     * Generated once per open so a retry after a network blip reuses the same
     * id and the backend can ignore a duplicate submit.
     */
    const [requestId, setRequestId] = React.useState<string>("")

    const existingByItem = React.useMemo(() => {
        const map: Record<string, { dispatched: number; outstanding: number }> =
            {}

        for (const dispatch of existingDispatches) {
            map[dispatch.item_detail_id] = {
                dispatched: dispatch.quantity,
                outstanding: dispatch.outstanding_quantity,
            }
        }

        return map
    }, [existingDispatches])

    /* Reset + load reusable (Fixed) items whenever the dialog opens. */
    React.useEffect(() => {
        if (!open) return

        setSearch("")
        setQuantities({})
        setError(null)
        setSubmitting(false)
        setLoadError(null)
        setLoadingItems(true)
        setDeliverers([])
        setDeliverersLoading(true)
        setSelectedDelivererId("")
        setRequestId(
            typeof crypto !== "undefined" && "randomUUID" in crypto
                ? crypto.randomUUID()
                : "",
        )

        let cancelled = false

        fetchFixedItems()
            .then((data) => {
                if (!cancelled) setItems(data)
            })
            .catch((error) => {
                if (!cancelled) {
                    setLoadError(
                        extractApiError(
                            error,
                            "Failed to load reusable equipment.",
                        ),
                    )
                }
            })
            .finally(() => {
                if (!cancelled) setLoadingItems(false)
            })

        fetchDeliverers()
            .then((data) => {
                if (!cancelled) setDeliverers(data)
            })
            .catch((error) => {
                if (!cancelled) {
                    setDeliverers([])
                    setLoadError(
                        extractApiError(
                            error,
                            "Failed to load delivery staff.",
                        ),
                    )
                }
            })
            .finally(() => {
                if (!cancelled) setDeliverersLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [open])

    const query = search.trim().toLowerCase()
    const visibleItems = items.filter((item) => {
        if (!query) return true
        return [item.name, item.description, item.item_number]
            .filter(Boolean)
            .some((field) => field!.toLowerCase().includes(query))
    })

    // Most frequently dispatched items first, so the usual rentals sit on top.
    const frequentItems = visibleItems.filter((item) => item.dispatch_count > 0)
    const otherItems = visibleItems.filter((item) => item.dispatch_count === 0)
    const grouped = !query && frequentItems.length > 0

    const cart = Object.entries(quantities)
        .filter(([, qty]) => qty > 0)
        .map(([id, qty]) => ({ item_detail_id: id, quantity: qty }))

    const totalUnits = cart.reduce((sum, line) => sum + line.quantity, 0)

    const handleSubmit = async () => {
        if (submitting) return

        if (cart.length === 0) {
            setError("Add at least one item to dispatch.")
            return
        }

        setError(null)

        if (!selectedDelivererId) {
            setError("Select who will deliver the equipment.")
            return
        }

        try {
            setSubmitting(true)
            const dispatches = await dispatchEquipment(funeralCaseId, {
                client_request_id: requestId || undefined,
                dispatched_by: selectedDelivererId,
                items: cart,
            })
            toast.success(
                `Dispatched ${totalUnits} item${totalUnits === 1 ? "" : "s"} successfully.`,
            )
            onDispatched(dispatches)
            onOpenChange(false)
        } catch (error) {
            const message = extractApiError(
                error,
                "Failed to dispatch equipment.",
            )
            setError(message)
            toast.error(message)
        } finally {
            setSubmitting(false)
        }
    }

    const stepQuantity = (id: string, delta: number) => {
        setQuantities((prev) => {
            const item = items.find((entry) => entry.id === id)
            const max = item?.stock ?? 0
            const next = Math.min(max, Math.max(0, (prev[id] ?? 0) + delta))
            return { ...prev, [id]: next }
        })
        setError(null)
    }

    const renderItem = (item: FixedItemDetail) => {
        const outOfStock = item.stock <= 0
        const disabled = outOfStock || submitting
        const qty = quantities[item.id] ?? 0
        const existing = existingByItem[item.id]

        return (
            <li
                key={item.id}
                className={cn(
                    "flex items-center gap-3 px-3 py-3",
                    disabled && "opacity-55",
                )}
            >
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                        {item.name ?? "Item"}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        <span className="truncate">
                            {[item.description, item.item_number]
                                .filter(Boolean)
                                .join(" · ")}
                        </span>
                        {existing && existing.outstanding > 0 && (
                            <span className="shrink-0 rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                                {existing.outstanding} already out
                            </span>
                        )}
                    </div>
                </div>

                <Badge
                    variant="outline"
                    className={cn(
                        "shrink-0 tabular-nums",
                        outOfStock &&
                            "border-destructive/30 text-destructive",
                    )}
                >
                    {outOfStock ? "Out of stock" : `${item.stock} in stock`}
                </Badge>

                <div className="flex items-center gap-1.5">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        aria-label={`Decrease ${item.name}`}
                        className="h-7 w-7"
                        disabled={disabled || qty <= 0}
                        onClick={() => stepQuantity(item.id, -1)}
                    >
                        <Minus className="h-3.5 w-3.5" />
                    </Button>

                    <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={item.stock}
                        value={qty}
                        disabled={disabled}
                        onChange={(event) => {
                            const next = Number(event.target.value)
                            setQuantities((prev) => ({
                                ...prev,
                                [item.id]: Number.isFinite(next)
                                    ? Math.max(
                                          0,
                                          Math.min(
                                              item.stock,
                                              Math.floor(next),
                                          ),
                                      )
                                    : 0,
                            }))
                            setError(null)
                        }}
                        className="h-7 w-14 text-center tabular-nums"
                        aria-label={`Quantity for ${item.name}`}
                    />

                    <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        aria-label={`Increase ${item.name}`}
                        className="h-7 w-7"
                        disabled={disabled || qty >= item.stock}
                        onClick={() => stepQuantity(item.id, 1)}
                    >
                        <Plus className="h-3.5 w-3.5" />
                    </Button>
                </div>
            </li>
        )
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => !submitting && onOpenChange(next)}
        >
            <DialogContent className="flex max-h-[92vh] max-w-2xl! flex-col gap-0 overflow-hidden p-0">
                <DialogHeader className="shrink-0 space-y-3 border-b bg-muted/30 px-6 py-5">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <PackagePlus className="h-5 w-5" />
                        </div>
                        <div className="space-y-1">
                            <DialogTitle className="text-base font-semibold">
                                Dispatch Equipment
                            </DialogTitle>
                            <DialogDescription className="text-sm leading-relaxed">
                                Pick everything released for{" "}
                                {caseNumber ? (
                                    <span className="font-medium text-foreground">
                                        {caseNumber}
                                    </span>
                                ) : (
                                    "this wake"
                                )}{" "}
                                in one go. Stock is deducted immediately, and
                                the same item can be dispatched again later.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                {loadError ? (
                    <div
                        role="alert"
                        className="m-6 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs leading-relaxed text-destructive"
                    >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{loadError}</span>
                    </div>
                ) : (
                    <>
                        {/* Delivered by */}
                        <div className="shrink-0 border-b px-6 py-3">
                            <Label htmlFor="dispatch-delivered-by">
                                Delivered by
                            </Label>
                            <Select
                                id="dispatch-delivered-by"
                                onValueChange={(value) => {
                                    setSelectedDelivererId(value ?? "")
                                    setError(null)
                                }}
                                defaultValue={selectedDelivererId || undefined}
                                disabled={submitting || deliverersLoading}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select a driver or rider">
                                        {(() => {
                                            const d = (deliverers ?? []).find(
                                                (del) => del.id === selectedDelivererId,
                                            )
                                            return d
                                                ? `${d.name}${
                                                          d.role ? ` (${d.role})` : ""
                                                      }`
                                                : "Select a driver or rider"
                                        })()}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {(deliverers ?? []).length === 0 || deliverersLoading ? (
                                        <SelectItem disabled>
                                            {deliverersLoading
                                                ? "Loading…"
                                                : "No delivery staff available"}
                                        </SelectItem>
                                    ) : (
                                        (deliverers ?? []).map((d) => (
                                            <SelectItem key={d.id} value={d.id}>
                                                {d.name}
                                                {d.role ? ` (${d.role})` : ""}
                                            </SelectItem>
                                        ))
                                    )}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Search */}
                        <div className="shrink-0 border-b px-6 py-3">
                            <div className="relative">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Search reusable equipment…"
                                    className="pl-9"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => setSearch("")}
                                        aria-label="Clear search"
                                        className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition hover:text-foreground"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Item list */}
                        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
                            {loadingItems ? (
                                <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Loading equipment…
                                </div>
                            ) : items.length === 0 ? (
                                <p className="py-12 text-center text-sm text-muted-foreground">
                                    No reusable (Fixed) equipment is set up
                                    yet.
                                </p>
                            ) : visibleItems.length === 0 ? (
                                <p className="py-12 text-center text-sm text-muted-foreground">
                                    No equipment matches “{search}”.
                                </p>
                            ) : grouped ? (
                                <div className="space-y-1">
                                    <SectionHeading
                                        icon={
                                            <TrendingUp className="h-3 w-3" />
                                        }
                                        label="Commonly dispatched"
                                    />
                                    <ul className="divide-y">
                                        {frequentItems.map(renderItem)}
                                    </ul>

                                    {otherItems.length > 0 && (
                                        <>
                                            <SectionHeading
                                                icon={
                                                    <Boxes className="h-3 w-3" />
                                                }
                                                label="Other equipment"
                                            />
                                            <ul className="divide-y">
                                                {otherItems.map(renderItem)}
                                            </ul>
                                        </>
                                    )}
                                </div>
                            ) : (
                                <ul className="divide-y">
                                    {visibleItems.map(renderItem)}
                                </ul>
                            )}
                        </div>

                        {error && (
                            <p
                                role="alert"
                                className="shrink-0 border-t bg-destructive/5 px-6 py-2 text-xs text-destructive"
                            >
                                {error}
                            </p>
                        )}

                        <Separator />

                        <DialogFooter className="flex shrink-0 flex-row items-center justify-between gap-3 px-6 py-4 sm:justify-between">
                            <span className="text-xs text-muted-foreground">
                                {cart.length === 0 ? (
                                    "No items selected"
                                ) : (
                                    <>
                                        <span className="font-medium text-foreground">
                                            {cart.length}
                                        </span>{" "}
                                        item{cart.length === 1 ? "" : "s"} ·{" "}
                                        <span className="font-medium text-foreground">
                                            {totalUnits}
                                        </span>{" "}
                                        unit{totalUnits === 1 ? "" : "s"}
                                    </>
                                )}
                            </span>

                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => onOpenChange(false)}
                                    disabled={submitting}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="button"
                                    onClick={handleSubmit}
                                    disabled={
                                        submitting ||
                                        loadingItems ||
                                        !!loadError ||
                                        cart.length === 0
                                    }
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            Dispatching…
                                        </>
                                    ) : (
                                        <>
                                            <PackagePlus className="h-3.5 w-3.5" />
                                            Dispatch
                                        </>
                                    )}
                                </Button>
                            </div>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    )
}

const SectionHeading = ({
    icon,
    label,
}: {
    icon: React.ReactNode
    label: string
}) => (
    <div className="flex items-center gap-1.5 px-3 pt-2 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {icon}
        {label}
    </div>
)

export default DispatchEquipmentDialog
