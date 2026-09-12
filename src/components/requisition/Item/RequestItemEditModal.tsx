import { useState, useEffect, useMemo } from "react";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { Loader2, Check } from "lucide-react";

import type {
    Item,
    ItemDetail,
    RequestItem,
    UpdateRequestItemPayload,
} from "@/types/requisition.type";
import {
    fetchItems,
    fetchItemDetails,
    updateRequestItem,
    addRequestItem,
} from "@/services/requisition.service";

import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

interface Props {
    requestId: string;
    item: RequestItem | null; // null = add mode
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSaved: () => Promise<void> | void;
}

const OTHER = "__other__";

function todayISO() {
    return new Date().toISOString().split("T")[0];
}

export default function RequestItemEditModal({
    requestId,
    item,
    open,
    onOpenChange,
    onSaved,
}: Props) {
    const isEditMode = item !== null;

    // ---- Master data ----
    const [allItems, setAllItems] = useState<Item[]>([]);
    const [loadingItems, setLoadingItems] = useState(false);
    const [itemDetails, setItemDetails] = useState<Record<string, ItemDetail[]>>({});
    const [loadingDetails, setLoadingDetails] = useState(false);

    // ---- Form state ----
    // selectedItemId = actual item id OR OTHER
    const [selectedItemId, setSelectedItemId] = useState<string>("");
    // selectedDetailId = actual detail id OR OTHER
    const [selectedDetailId, setSelectedDetailId] = useState<string>("");

    // New item fields (shown when selectedItemId === OTHER)
    const [newItemName, setNewItemName] = useState("");
    const [newItemType, setNewItemType] = useState<"fixed" | "consumable" | "">("");
    const [newItemUnit, setNewItemUnit] = useState("");
    const [newItemDetailDescription, setNewItemDetailDescription] = useState("");

    // New detail for existing item (shown when selectedDetailId === OTHER)
    const [newDetailDescription, setNewDetailDescription] = useState("");

    // Common fields
    const [quantity, setQuantity] = useState<number>(1);
    const [reason, setReason] = useState("");
    const [neededAt, setNeededAt] = useState<string>("");

    const [saving, setSaving] = useState(false);

    // ---- Load all items on mount ----
    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        async function load() {
            setLoadingItems(true);
            try {
                const res = await fetchItems();
                if (!cancelled) setAllItems(res.data ?? []);
            } catch {
                if (!cancelled) toast.error("Failed to load items");
            } finally {
                if (!cancelled) setLoadingItems(false);
            }
        }
        load();
        return () => {
            cancelled = true;
        };
    }, [open]);

    // ---- Prefill form when item changes (edit mode) ----
    useEffect(() => {
        if (!open) return;

        if (!item) {
            // Add mode — reset to defaults
            setSelectedItemId("");
            setSelectedDetailId("");
            setNewItemName("");
            setNewItemType("");
            setNewItemUnit("");
            setNewItemDetailDescription("");
            setNewDetailDescription("");
            setQuantity(1);
            setReason("");
            setNeededAt("");
            return;
        }

        // Edit mode — populate from item
        const detail = item.item; // ItemDetail from backend
        const parentItemId = detail?.item?.id ?? "";
        setSelectedItemId(parentItemId);
        setSelectedDetailId(String(item.item_detail_id ?? ""));
        setNewItemName("");
        setNewItemType("");
        setNewItemUnit("");
        setNewItemDetailDescription("");
        setNewDetailDescription("");
        setQuantity(item.quantity);
        setReason(item.reason ?? "");
        setNeededAt(item.needed_at ? String(item.needed_at).split(" ")[0] : "");
    }, [item, open]);

    // ---- Fetch details when selected item changes ----
    useEffect(() => {
        if (!open) return;
        if (!selectedItemId || selectedItemId === OTHER) return;
        if (itemDetails[selectedItemId]) return;

        let cancelled = false;
        async function load() {
            setLoadingDetails(true);
            try {
                const res = await fetchItemDetails(selectedItemId);
                if (!cancelled) {
                    setItemDetails((prev) => ({
                        ...prev,
                        [selectedItemId]: res.data.data ?? [],
                    }));
                }
            } catch {
                if (!cancelled) toast.error("Failed to load item details");
            } finally {
                if (!cancelled) setLoadingDetails(false);
            }
        }
        load();
        return () => {
            cancelled = true;
        };
    }, [selectedItemId, open, itemDetails]);

    // ---- Build payload ----
    const payload: UpdateRequestItemPayload | null = useMemo(() => {
        if (!selectedItemId) return null;
        if (quantity <= 0) return null;

        const base: UpdateRequestItemPayload = {
            item_detail_id: null,
            quantity,
            reason: reason.trim() || null,
            needed_at: neededAt || null,
        };

        // Case 1: brand-new item + detail
        if (selectedItemId === OTHER) {
            if (!newItemName.trim() || !newItemType || !newItemUnit.trim()) return null;
            if (!newItemDetailDescription.trim()) return null;
            return {
                ...base,
                is_new_item: true,
                item_name: newItemName.trim(),
                item_type: newItemType,
                item_unit: newItemUnit.trim(),
                item_detail_description: newItemDetailDescription.trim(),
            };
        }

        // Case 2: new detail for existing item
        if (selectedDetailId === OTHER) {
            if (!newDetailDescription.trim()) return null;
            return {
                ...base,
                item_id: selectedItemId,
                item_detail_description: newDetailDescription.trim(),
            };
        }

        // Case 3: existing detail
        if (!selectedDetailId) return null;
        return {
            ...base,
            item_detail_id: selectedDetailId,
        };
    }, [
        selectedItemId,
        selectedDetailId,
        newItemName,
        newItemType,
        newItemUnit,
        newItemDetailDescription,
        newDetailDescription,
        quantity,
        reason,
        neededAt,
    ]);

    const canSave = payload !== null && !saving;

    // ---- Submit ----
    async function handleSave() {
        if (!payload) {
            toast.error("Please complete all required fields.");
            return;
        }

        try {
            setSaving(true);

            if (isEditMode && item) {
                await updateRequestItem(item.id, payload);
                toast.success("Item updated");
            } else {
                await addRequestItem(requestId, payload);
                toast.success("Item added");
            }

            await onSaved();
            onOpenChange(false);
        } catch (error) {
            const axiosError = error as AxiosError<{ message?: string }>;
            toast.error(
                axiosError.response?.data?.message ?? "Failed to save item."
            );
        } finally {
            setSaving(false);
        }
    }

    // ---- Render ----
    const availableDetails =
        selectedItemId && selectedItemId !== OTHER
            ? itemDetails[selectedItemId] ?? []
            : [];

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="bottom"
                className="mx-4 mb-4 max-h-[92vh] rounded-3xl overflow-y-auto px-6 py-4 flex flex-col"
            >
                <SheetHeader>
                    <SheetTitle className="text-lg">
                        {isEditMode ? "Edit Item" : "Add Item"}
                    </SheetTitle>
                </SheetHeader>

                <div className="mt-4 space-y-5 flex-1 pb-24">
                    {/* ITEM SELECTOR */}
                    <div className="space-y-2">
                        <Label>Item</Label>
                        {loadingItems ? (
                            <div className="flex items-center gap-2 rounded-md border p-2 text-sm text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Loading items...
                            </div>
                        ) : (
                            <Select
                                value={selectedItemId}
                                onValueChange={(v) => {
                                    setSelectedItemId(v || "");
                                    setSelectedDetailId("");
                                    setNewDetailDescription("");
                                }}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select an item">
                                        {selectedItemId
                                            ? allItems.find(i => i.id === selectedItemId)?.name ?? "Loading..."
                                            : "Select an item"}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {allItems.map((i) => (
                                        <SelectItem key={i.id} value={i.id}>
                                            {i.name}
                                        </SelectItem>
                                    ))}
                                    <SelectItem value={OTHER}>
                                        Others (Create New Item)
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    </div>

                    {/* NEW ITEM FIELDS (Case 1) */}
                    {selectedItemId === OTHER && (
                        <div className="space-y-4 border-l-2 border-muted pl-4">
                            <div className="space-y-2">
                                <Label>Item Name *</Label>
                                <Input
                                    value={newItemName}
                                    onChange={(e) => setNewItemName(e.target.value)}
                                    placeholder="e.g., Ballpen"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Item Type *</Label>
                                <Select
                                    value={newItemType}
                                    onValueChange={(v) =>
                                        setNewItemType(v as "fixed" | "consumable")
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="fixed">Fixed</SelectItem>
                                        <SelectItem value="consumable">Consumable</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Unit *</Label>
                                <Input
                                    value={newItemUnit}
                                    onChange={(e) => setNewItemUnit(e.target.value)}
                                    placeholder="e.g., pcs, box, kg"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Description *</Label>
                                <Textarea
                                    value={newItemDetailDescription}
                                    onChange={(e) =>
                                        setNewItemDetailDescription(e.target.value)
                                    }
                                    placeholder="Describe the new item"
                                />
                            </div>
                        </div>
                    )}

                    {/* DETAIL SELECTOR (Cases 2 & 3) */}
                    {selectedItemId && selectedItemId !== OTHER && (
                        <div className="space-y-2">
                            <Label>Item Detail</Label>
                            {loadingDetails && availableDetails.length === 0 ? (
                                <div className="flex items-center gap-2 rounded-md border p-2 text-sm text-muted-foreground">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Loading details...
                                </div>
                            ) : (
                                <Select
                                    value={selectedDetailId}
                                    onValueChange={(v) => {
                                        setSelectedDetailId(v || "");
                                        setNewDetailDescription("");
                                    }}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select item detail">
                                            {selectedDetailId === OTHER
                                                ? "Others (Create New Detail)"
                                                : selectedDetailId
                                                    ? availableDetails.find(d => String(d.id) === selectedDetailId)?.description
                                                        ?? "Loading..."
                                                    : "Select item detail"}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {availableDetails.length === 0 ? (
                                            <SelectItem value="__none__" disabled>
                                                No details available
                                            </SelectItem>
                                        ) : (
                                            availableDetails.map((d) => (
                                                <SelectItem key={d.id} value={String(d.id)}>
                                                    {d.description}
                                                </SelectItem>
                                            ))
                                        )}
                                        <SelectItem value={OTHER}>
                                            Others (Create New Detail)
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            )}

                            {selectedDetailId === OTHER && (
                                <div className="mt-2 space-y-2 border-l-2 border-muted pl-4">
                                    <Label>New Detail Description *</Label>
                                    <Textarea
                                        value={newDetailDescription}
                                        onChange={(e) =>
                                            setNewDetailDescription(e.target.value)
                                        }
                                        placeholder="Describe the new detail"
                                    />
                                </div>
                            )}
                        </div>
                    )}

                    <Separator />

                    {/* QUANTITY */}
                    <div className="space-y-2">
                        <Label>Quantity *</Label>
                        <Input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            value={quantity === 0 ? "" : quantity}
                            onChange={(e) => {
                                const v = e.target.value;
                                if (v === "") {
                                    setQuantity(0);
                                    return;
                                }
                                const n = parseInt(v, 10);
                                if (!isNaN(n) && n >= 0) setQuantity(n);
                            }}
                            onBlur={() => {
                                if (quantity < 1) setQuantity(1);
                            }}
                        />
                    </div>

                    {/* REASON */}
                    <div className="space-y-2">
                        <Label>Reason</Label>
                        <Textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Optional reason for this item"
                        />
                    </div>

                    {/* NEEDED BY */}
                    <div className="space-y-2">
                        <Label>Needed By</Label>
                        <Input
                            type="date"
                            min={todayISO()}
                            value={neededAt}
                            onChange={(e) => setNeededAt(e.target.value)}
                        />
                    </div>
                </div>

                {/* Sticky footer */}
                <div className="sticky bottom-0 -mx-6 px-6 pt-3 pb-2 bg-background border-t">
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            className="flex-1"
                            onClick={() => onOpenChange(false)}
                            disabled={saving}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            className="flex-1"
                            onClick={handleSave}
                            disabled={!canSave}
                        >
                            {saving ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Check className="mr-2 h-4 w-4" />
                                    {isEditMode ? "Save" : "Add"}
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}