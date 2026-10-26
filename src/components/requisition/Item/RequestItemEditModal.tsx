import { useState, useEffect, useMemo, useRef } from "react";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import {
    Loader2,
    Check,
    Camera,
    Folder,
    X,
    Trash2,
    Eye,
} from "lucide-react";

import type {
    Item,
    ItemDetail,
    RequestItem,
    UpdateRequestItemPayload,
} from "@/types/requisition.type";
import type { JobOrderSummary } from "@/types/manufacturing.type";
import {
    fetchItems,
    fetchItemDetails,
    fetchSelectableJobOrders,
    updateRequestItem,
    addRequestItem,
} from "@/services/requisition.service";
import { useAuth } from "@/contexts/AuthContext";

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
const NO_JOB_ORDER = "__none__";
const MANUFACTURING_ROLES = ["carpenter", "painter", "designer"];

function todayISO() {
    return new Date().toISOString().split("T")[0];
}

function jobOrderLabel(job?: JobOrderSummary | null) {
    if (!job) return "Job order";
    const identity = job.serial_num
        ? `${job.serial_num}`
        : `${job.id}`;
    return job.casket_name ? `${identity} · ${job.casket_name}` : identity;
}

export default function RequestItemEditModal({
    requestId,
    item,
    open,
    onOpenChange,
    onSaved,
}: Props) {
    const isEditMode = item !== null;
    const cameraInputRef = useRef<HTMLInputElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { user } = useAuth();
    const userId = user?.id;
    const canLinkJobOrder = MANUFACTURING_ROLES.includes(
        user?.active_role ?? ""
    );

    // ---- Master data ----
    const [allItems, setAllItems] = useState<Item[]>([]);
    const [loadingItems, setLoadingItems] = useState(false);
    const [itemDetails, setItemDetails] = useState<Record<string, ItemDetail[]>>({});
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [jobOrders, setJobOrders] = useState<JobOrderSummary[]>([]);
    const [loadingJobOrders, setLoadingJobOrders] = useState(false);

    // ---- Form state ----
    const [selectedItemId, setSelectedItemId] = useState<string>("");
    const [selectedDetailId, setSelectedDetailId] = useState<string>("");

    const [newItemName, setNewItemName] = useState("");
    const [newItemType, setNewItemType] = useState<"fixed" | "consumable" | "">("");
    const [newItemUnit, setNewItemUnit] = useState("");
    const [newItemDetailDescription, setNewItemDetailDescription] = useState("");

    const [newDetailDescription, setNewDetailDescription] = useState("");

    // ---- Image state ----
    // Newly selected file (not yet uploaded)
    const [imageFile, setImageFile] = useState<File | null>(null);
    // Object URL for preview of the newly selected file
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    // Whether to remove the existing image (edit mode)
    const [removeExistingImage, setRemoveExistingImage] = useState(false);

    // ---- Common fields ----
    const [quantity, setQuantity] = useState<number>(1);
    const [reason, setReason] = useState("");
    const [neededAt, setNeededAt] = useState<string>("");
    const [jobOrderId, setJobOrderId] = useState<string>("");

    const [saving, setSaving] = useState(false);

    const getDefaultNeededDate = () => {
        const date = new Date();
        date.setDate(date.getDate() + 7);
        return date.toISOString().split("T")[0];
    };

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

    // ---- Load the worker's job orders ----
    useEffect(() => {
        if (!open || !userId || !canLinkJobOrder) return;

        let cancelled = false;

        async function loadJobOrders() {
            setLoadingJobOrders(true);
            try {
                const jobs = await fetchSelectableJobOrders(userId!);
                if (!cancelled) setJobOrders(jobs);
            } catch {
                if (!cancelled) setJobOrders([]);
            } finally {
                if (!cancelled) setLoadingJobOrders(false);
            }
        }

        loadJobOrders();

        return () => {
            cancelled = true;
        };
    }, [open, userId, canLinkJobOrder]);

    // ---- Prefill form when item changes ----
    useEffect(() => {
        if (!open) return;

        // Clear file/camera input values each time we open
        if (cameraInputRef.current) cameraInputRef.current.value = "";
        if (fileInputRef.current) fileInputRef.current.value = "";

        if (!item) {
            // Add mode — reset
            setSelectedItemId("");
            setSelectedDetailId("");
            setNewItemName("");
            setNewItemType("");
            setNewItemUnit("");
            setNewItemDetailDescription("");
            setNewDetailDescription("");
            setQuantity(1);
            setReason("");
            setNeededAt(getDefaultNeededDate);
            setImageFile(null);
            setImagePreview(null);
            setRemoveExistingImage(false);
            setJobOrderId("");
            return;
        }

        // Edit mode — populate
        const detail = item.item_detail;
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
        setImageFile(null);
        setImagePreview(null);
        setRemoveExistingImage(false);
        setJobOrderId(
            item.casket_request_id ? String(item.casket_request_id) : ""
        );
    }, [item, open]);

    // ---- Cleanup preview URL on unmount / change ----
    useEffect(() => {
        return () => {
            if (imagePreview) URL.revokeObjectURL(imagePreview);
        };
    }, [imagePreview]);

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

    // ---- Image handlers ----
    function handlePickCamera() {
        cameraInputRef.current?.click();
    }

    function handlePickFile() {
        fileInputRef.current?.click();
    }

    function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;

        // Basic client-side validation
        if (!file.type.startsWith("image/")) {
            toast.error("Please select an image file.");
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error("Image must be smaller than 5MB.");
            return;
        }

        // Revoke any previous preview
        if (imagePreview) URL.revokeObjectURL(imagePreview);

        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
        setRemoveExistingImage(false);
    }

    function handleClearNewImage() {
        if (imagePreview) URL.revokeObjectURL(imagePreview);
        setImageFile(null);
        setImagePreview(null);
        if (cameraInputRef.current) cameraInputRef.current.value = "";
        if (fileInputRef.current) fileInputRef.current.value = "";
    }

    function handleRemoveExistingImage() {
        setRemoveExistingImage(true);
        if (imagePreview) URL.revokeObjectURL(imagePreview);
        setImageFile(null);
        setImagePreview(null);
        if (cameraInputRef.current) cameraInputRef.current.value = "";
        if (fileInputRef.current) fileInputRef.current.value = "";
    }

    // ---- Preview logic ----
    // Determine what to show in the image slot.
    // `image_path` is the source of truth for whether an image exists — `image_url`
    // can be a non-null storage URL even when no image was ever uploaded.
    const existingImageUrl =
        !removeExistingImage && !imageFile && item?.image_path
            ? item.image_url ?? null
            : null;
    const previewSrc = imagePreview ?? existingImageUrl;

    // ---- Build payload ----
    const payload: UpdateRequestItemPayload | null = useMemo(() => {
        if (!selectedItemId) return null;
        if (quantity <= 0) return null;

        const base: UpdateRequestItemPayload = {
            item_detail_id: null,
            quantity,
            reason: reason.trim() || null,
            needed_at: neededAt || null,
            ...(canLinkJobOrder
                ? {
                      casket_request_id: jobOrderId
                          ? Number(jobOrderId)
                          : null,
                  }
                : {}),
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
        jobOrderId,
        canLinkJobOrder,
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

            // Attach image to payload (if selected or marked for removal)
            const finalPayload: UpdateRequestItemPayload = {
                ...payload,
                ...(imageFile ? { image: imageFile } : {}),
                ...(removeExistingImage && !imageFile
                    ? { remove_image: true }
                    : {}),
            };

            if (isEditMode && item) {
                await updateRequestItem(item.id, finalPayload);
                toast.success("Item updated");
            } else {
                await addRequestItem(requestId, finalPayload);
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
                className="mx-3 mt-8 max-h-[92vh] rounded-2xl overflow-y-auto px-4 pt-2 flex flex-col"
            >
                <SheetHeader className="p-0 pr-10">
                    <SheetTitle className="text-base">
                        {isEditMode ? "Edit Item" : "Add Item"}
                    </SheetTitle>
                </SheetHeader>

                <div className="pt-3 space-y-4 flex-1 pb-24">
                    {/* IMAGE SECTION */}
                    <div className="space-y-2">
                        <Label>Item Image</Label>

                        {/* Hidden camera + file inputs */}
                        <input
                            ref={cameraInputRef}
                            type="file"
                            accept="image/*,dummy/allowAndroidCamera"
                            capture="environment"
                            className="hidden"
                            onChange={handleFileChange}
                        />
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFileChange}
                        />

                        {previewSrc ? (
                            <div className="relative rounded-md border overflow-hidden bg-muted">
                                <img
                                    src={previewSrc}
                                    alt="Item"
                                    className="w-full h-32 object-cover"
                                />
                                <div className="absolute top-2 right-2 flex gap-1">
                                    {/* View full */}
                                    <a
                                        href={previewSrc}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="h-7 w-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
                                        aria-label="View full image"
                                    >
                                        <Eye className="h-3.5 w-3.5" />
                                    </a>
                                    {/* Remove */}
                                    <button
                                        type="button"
                                        onClick={
                                            imageFile
                                                ? handleClearNewImage
                                                : handleRemoveExistingImage
                                        }
                                        className="h-7 w-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-red-600"
                                        aria-label="Remove image"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                                {imageFile && (
                                    <span className="absolute bottom-2 left-2 text-[10px] bg-primary text-primary-foreground px-1.5 py-0.5 rounded">
                                        New
                                    </span>
                                )}
                            </div>
                        ) : (
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 h-10 text-xs"
                                    onClick={handlePickCamera}
                                >
                                    <Camera className="mr-1.5 h-4 w-4" />
                                    Camera
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 h-10 text-xs"
                                    onClick={handlePickFile}
                                >
                                    <Folder className="mr-1.5 h-4 w-4" />
                                    File
                                </Button>
                            </div>
                        )}

                        {/* Helper row: replace via camera/file / remove */}
                        {previewSrc && (
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 h-8 text-xs"
                                    onClick={handlePickCamera}
                                >
                                    <Camera className="mr-1.5 h-3.5 w-3.5" />
                                    Camera
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 h-8 text-xs"
                                    onClick={handlePickFile}
                                >
                                    <Folder className="mr-1.5 h-3.5 w-3.5" />
                                    File
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="flex-1 h-8 text-xs text-destructive hover:text-destructive"
                                    onClick={
                                        imageFile
                                            ? handleClearNewImage
                                            : handleRemoveExistingImage
                                    }
                                >
                                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                    Remove
                                </Button>
                            </div>
                        )}
                    </div>

                    <Separator />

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
                                            ? allItems.find(
                                                  (i) => i.id === selectedItemId
                                              )?.name ?? "Loading..."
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
                        <div className="space-y-3 border-l-2 border-muted pl-3">
                            <div className="space-y-1.5">
                                <Label className="text-xs">Item Name *</Label>
                                <Input
                                    value={newItemName}
                                    onChange={(e) => setNewItemName(e.target.value)}
                                    placeholder="e.g., Ballpen"
                                    className="h-9"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">Item Type *</Label>
                                <Select
                                    value={newItemType}
                                    onValueChange={(v) =>
                                        setNewItemType(v as "fixed" | "consumable")
                                    }
                                >
                                    <SelectTrigger className="w-full h-9">
                                        <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="fixed">Fixed</SelectItem>
                                        <SelectItem value="consumable">
                                            Consumable
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">Unit *</Label>
                                <Input
                                    value={newItemUnit}
                                    onChange={(e) => setNewItemUnit(e.target.value)}
                                    placeholder="e.g., pcs, box, kg"
                                    className="h-9"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">Description *</Label>
                                <Textarea
                                    value={newItemDetailDescription}
                                    onChange={(e) =>
                                        setNewItemDetailDescription(e.target.value)
                                    }
                                    placeholder="Describe the new item"
                                    className="min-h-[60px] text-sm"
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
                                                  ? availableDetails.find(
                                                        (d) =>
                                                            String(d.id) ===
                                                            selectedDetailId
                                                    )?.description ?? "Loading..."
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
                                                <SelectItem
                                                    key={d.id}
                                                    value={String(d.id)}
                                                >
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
                                <div className="mt-2 space-y-1.5 border-l-2 border-muted pl-3">
                                    <Label className="text-xs">
                                        New Detail Description *
                                    </Label>
                                    <Textarea
                                        value={newDetailDescription}
                                        onChange={(e) =>
                                            setNewDetailDescription(e.target.value)
                                        }
                                        placeholder="Describe the new detail"
                                        className="min-h-[60px] text-sm"
                                    />
                                </div>
                            )}
                        </div>
                    )}

                    {/* JOB ORDER (manufacturing roles only) */}
                    {canLinkJobOrder && (
                        <div className="space-y-1.5">
                            <Label className="text-xs">Related Job Order</Label>
                            <Select
                                value={jobOrderId || NO_JOB_ORDER}
                                onValueChange={(value) =>
                                    setJobOrderId(
                                        !value || value === NO_JOB_ORDER
                                            ? ""
                                            : value
                                    )
                                }
                                disabled={loadingJobOrders}
                            >
                                <SelectTrigger className="w-full h-9">
                                    <SelectValue
                                        placeholder={
                                            loadingJobOrders
                                                ? "Loading job orders..."
                                                : "Select a job order"
                                        }
                                    >
                                        {loadingJobOrders
                                            ? "Loading job orders..."
                                            : jobOrderId
                                            ? jobOrderLabel(
                                                  jobOrders.find(
                                                      (job) =>
                                                          String(job.id) ===
                                                          jobOrderId
                                                  )
                                              )
                                            : jobOrders.length === 0
                                            ? "No active job orders"
                                            : "No job order"}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NO_JOB_ORDER}>
                                        No job order
                                    </SelectItem>
                                    {jobOrders.map((job) => (
                                        <SelectItem
                                            key={job.id}
                                            value={String(job.id)}
                                        >
                                            {jobOrderLabel(job)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-[11px] text-muted-foreground">
                                Link this item to one of your assigned casket
                                job orders.
                            </p>
                        </div>
                    )}

                    <Separator />

                    {/* QUANTITY */}
                    <div className="space-y-1.5">
                        <Label className="text-xs">Quantity *</Label>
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
                            className="h-9"
                        />
                    </div>

                    {/* REASON */}
                    <div className="space-y-1.5">
                        <Label className="text-xs">Reason</Label>
                        <Textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Optional reason for this item"
                            className="min-h-[60px] text-sm"
                        />
                    </div>

                    {/* NEEDED BY */}
                    <div className="space-y-1.5">
                        <Label className="text-xs">Needed By</Label>
                        <Input
                            type="date"
                            min={todayISO()}
                            value={neededAt}
                            onChange={(e) => setNeededAt(e.target.value)}
                            className="h-9"
                        />
                    </div>
                </div>

                {/* Sticky footer */}
                <div className="sticky bottom-0 -mx-4 px-4 pt-3 pb-2 bg-background border-t">
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            className="flex-1 h-9"
                            onClick={() => onOpenChange(false)}
                            disabled={saving}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            className="flex-1 h-9"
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