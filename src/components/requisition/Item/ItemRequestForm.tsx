import { useEffect, useRef, useState } from "react";
import {
    CalendarIcon,
    Loader2,
    AlertCircle,
    Plus,
    Trash2,
    Pencil,
    Camera,
    Folder,
} from "lucide-react";
import { toast } from "sonner";
import type { AxiosError } from "axios";

import {
    createRequest,
    fetchItems,
    fetchItemDetails,
} from "@/services/requisition.service";

import type { Item, ItemDetail } from "@/types/requisition.type";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

/* ============================================================
 * Types & helpers
 * ============================================================ */

interface Props {
    onSuccess?: () => void;
}

type StagedItem = {
    uid: string;
    item_id: string;
    item_detail_id: string;
    isOtherItem: boolean;
    isOtherDetail: boolean;
    item_name: string;
    item_type: string;
    item_unit: string;
    item_detail_description: string;
    quantity: string;
    needed_at: string;
    reason: string;
    image: File | null;
};

type DraftItem = Omit<StagedItem, "uid">;

const getDefaultNeededDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return date.toISOString().split("T")[0];
};

const makeUid = () =>
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const emptyDraft = (): DraftItem => ({
    item_id: "",
    item_detail_id: "",
    isOtherItem: false,
    isOtherDetail: false,
    item_name: "",
    item_type: "",
    item_unit: "",
    item_detail_description: "",
    quantity: "",
    needed_at: getDefaultNeededDate(),
    reason: "",
    image: null,
});

function FieldError({ message }: { message?: string }) {
    if (!message) return null;
    return (
        <p className="text-xs font-medium text-destructive" role="alert">
            {message}
        </p>
    );
}

/* ============================================================
 * ImagePicker — defined OUTSIDE so it doesn't remount
 * ============================================================ */

function ImagePicker({
    value,
    onChange,
}: {
    value: File | null;
    onChange: (file: File | null) => void;
}) {
    const [preview, setPreview] = useState<string | null>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!value) return setPreview(null);
        const url = URL.createObjectURL(value);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [value]);

    return (
        <div className="space-y-2">
            <input
                ref={cameraInputRef}
                type="file"
                accept="image/*,dummy/allowAndroidCamera" 
                capture="environment"
                className="hidden"
                onChange={(e) => onChange(e.target.files?.[0] ?? null)}
            />
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onChange(e.target.files?.[0] ?? null)}
            />

            <div className="flex gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => cameraInputRef.current?.click()}
                >
                    <Camera className="mr-1.5 h-4 w-4" />
                    Camera
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => fileInputRef.current?.click()}
                >
                    <Folder className="mr-1.5 h-4 w-4" />
                    File
                </Button>
            </div>

            {preview && (
                <div className="relative overflow-hidden rounded-md border">
                    <img
                        src={preview}
                        alt="preview"
                        className="max-h-40 w-full object-contain"
                    />
                    <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute right-2 top-2 h-7 px-2"
                        onClick={() => onChange(null)}
                    >
                        Remove
                    </Button>
                </div>
            )}
        </div>
    );
}

/* ============================================================
 * TruncatedSelect helpers — prevent dropdowns from widening the modal
 * ============================================================ */

function TruncatedSelectTrigger({
    className,
    ...props
}: React.ComponentProps<typeof SelectTrigger>) {
    return (
        <SelectTrigger
            {...props}
            className={cn(
                "w-full min-w-0 overflow-hidden [&>span]:truncate",
                className
            )}
        />
    );
}

function TruncatedSelectItem({
    className,
    ...props
}: React.ComponentProps<typeof SelectItem>) {
    return (
        <SelectItem
            {...props}
            className={cn(
                "max-w-[calc(100vw-4rem)] truncate",
                className
            )}
        />
    );
}

/* ============================================================
 * Main component
 * ============================================================ */

export default function RequestForm({ onSuccess }: Props) {
    const { user } = useAuth();

    const [items, setItems] = useState<Item[]>([]);
    const [itemDetails, setItemDetails] = useState<Record<string, ItemDetail[]>>({});
    const [loadingDetails, setLoadingDetails] = useState<Record<string, boolean>>({});

    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState<Record<string, string[]> | null>(null);

    const [draft, setDraft] = useState<DraftItem>(emptyDraft());
    const [staged, setStaged] = useState<StagedItem[]>([]);
    const [editingUid, setEditingUid] = useState<string | null>(null);

    useEffect(() => {
        getItems();
    }, []);

    async function getItems() {
        try {
            const response = await fetchItems();
            setItems(response.data || []);
        } catch (error) {
            console.error(error);
        }
    }

    async function getItemDetails(itemId: string) {
        if (!itemId) return;
        if (itemDetails[itemId]) return;
        setLoadingDetails((prev) => ({ ...prev, [itemId]: true }));
        try {
            const response = await fetchItemDetails(itemId);
            setItemDetails((prev) => ({
                ...prev,
                [itemId]: response.data.data ?? [],
            }));
        } catch (error) {
            console.error(error);
        } finally {
            setLoadingDetails((prev) => ({ ...prev, [itemId]: false }));
        }
    }

    async function refreshItemDetails(itemId: string) {
        if (!itemId) return;
        try {
            const response = await fetchItemDetails(itemId);
            setItemDetails((prev) => ({
                ...prev,
                [itemId]: response.data.data ?? [],
            }));
        } catch (error) {
            console.error(error);
        }
    }

    const updateDraft = <K extends keyof DraftItem>(
        field: K,
        value: DraftItem[K]
    ) => {
        setErrors(null);
        setDraft((prev) => {
            const next = { ...prev, [field]: value };

            if (field === "item_id") {
                next.item_detail_id = "";
                next.isOtherItem = value === "others";
                next.isOtherDetail = false;
                if (value !== "others") {
                    next.item_name = "";
                    next.item_type = "";
                    next.item_unit = "";
                    next.item_detail_description = "";
                }
                if (typeof value === "string" && value !== "others" && value !== "") {
                    getItemDetails(value);
                }
            }

            if (field === "item_detail_id") {
                next.isOtherDetail = value === "others";
                if (value !== "others") {
                    next.item_detail_description = "";
                }
            }

            return next;
        });
    };

    const validateDraft = (): Record<string, string[]> | null => {
        const errs: Record<string, string[]> = {};
        if (!draft.isOtherItem && !draft.item_id) {
            errs.item_id = ["Please select an item."];
        }
        if (draft.isOtherItem) {
            if (!draft.item_name.trim()) errs.item_name = ["Item name is required."];
            if (!draft.item_type) errs.item_type = ["Item type is required."];
            if (!draft.item_unit.trim()) errs.item_unit = ["Unit is required."];
            if (!draft.item_detail_description.trim())
                errs.item_detail_description = ["Description is required."];
        } else if (draft.isOtherDetail) {
            if (!draft.item_detail_description.trim())
                errs.item_detail_description = ["Description is required."];
        } else if (!draft.item_detail_id) {
            errs.item_detail_id = ["Please select an item detail."];
        }
        if (!draft.quantity || Number(draft.quantity) < 1) {
            errs.quantity = ["Quantity must be at least 1."];
        }
        return Object.keys(errs).length ? errs : null;
    };

    const addToStaged = () => {
        const errs = validateDraft();
        if (errs) {
            setErrors(errs);
            toast.error("Please fix the highlighted fields.");
            return;
        }
        setErrors(null);

        const stagedItem: StagedItem = { ...draft, uid: makeUid() };

        if (editingUid) {
            setStaged((prev) =>
                prev.map((s) => (s.uid === editingUid ? { ...stagedItem, uid: editingUid } : s))
            );
            setEditingUid(null);
            toast.success("Item updated.");
        } else {
            setStaged((prev) => [...prev, stagedItem]);
            toast.success("Item added to list.");
        }

        setDraft(emptyDraft());
    };

    const removeStaged = (uid: string) => {
        setStaged((prev) => prev.filter((s) => s.uid !== uid));
        if (editingUid === uid) {
            setEditingUid(null);
            setDraft(emptyDraft());
        }
    };

    const editStaged = (uid: string) => {
        const item = staged.find((s) => s.uid === uid);
        if (!item) return;
        const { uid: _drop, ...draftFromItem } = item;
        setDraft(draftFromItem);
        setEditingUid(uid);
        setErrors(null);
        document
            .getElementById("draft-form")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const cancelEdit = () => {
        setEditingUid(null);
        setDraft(emptyDraft());
        setErrors(null);
    };

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (staged.length === 0) {
            toast.error("Add at least one item before submitting.");
            return;
        }

        setSubmitting(true);

        const formData = new FormData();
        formData.append("user_id", user!.id);
        formData.append("emp_role", user!.active_role);

        const createdDetailIds: Record<string, string[]> = {};

        staged.forEach((item, index) => {
            const base = `items[${index}]`;

            if (item.isOtherItem) {
                formData.append(`${base}[is_new_item]`, "1");
                formData.append(`${base}[item_name]`, item.item_name);
                formData.append(`${base}[item_type]`, item.item_type);
                formData.append(`${base}[item_unit]`, item.item_unit);
                formData.append(
                    `${base}[item_detail_description]`,
                    item.item_detail_description
                );
            } else if (item.isOtherDetail) {
                createdDetailIds[item.item_id] ??= [];
                createdDetailIds[item.item_id].push(item.item_detail_description);

                formData.append(`${base}[is_new_item]`, "0");
                formData.append(`${base}[item_id]`, item.item_id);
                formData.append(
                    `${base}[item_detail_description]`,
                    item.item_detail_description
                );
            } else {
                formData.append(`${base}[is_new_item]`, "0");
                if (item.item_id) formData.append(`${base}[item_id]`, item.item_id);
                if (item.item_detail_id)
                    formData.append(`${base}[item_detail_id]`, item.item_detail_id);
            }

            formData.append(`${base}[quantity]`, String(Number(item.quantity)));
            if (item.reason) formData.append(`${base}[reason]`, item.reason);
            if (item.needed_at) formData.append(`${base}[needed_at]`, item.needed_at);
            if (item.image) formData.append(`${base}[image]`, item.image);
        });

        try {
            const response = await createRequest(formData);
            toast.success(response.message);
            setErrors(null);

            await getItems();
            for (const itemId of Object.keys(createdDetailIds)) {
                await refreshItemDetails(itemId);
            }

            setStaged([]);
            setDraft(emptyDraft());
            setEditingUid(null);
            onSuccess?.();
        } catch (error) {
            const axiosError = error as AxiosError;
            if (axiosError.status === 422) {
                const responseData = axiosError.response?.data as {
                    errors?: Record<string, string[]>;
                    message?: string;
                };
                const fieldErrors = responseData?.errors;
                if (fieldErrors && Object.keys(fieldErrors).length > 0) {
                    setErrors(fieldErrors);
                } else {
                    toast.error(responseData?.message || "Validation failed");
                }
            } else {
                const message =
                    (axiosError.response?.data as { message?: string })?.message ||
                    "An error occurred";
                toast.error(message);
            }
        } finally {
            setSubmitting(false);
        }
    }

    const availableItems = () =>
        items.filter((item) => item.id !== "others" && item.id !== "");

    const getUsedItemDetailIds = (currentItemId: string) => {
        const used = new Set<string>();
        staged.forEach((s) => {
            if (
                s.item_id === currentItemId &&
                !s.isOtherItem &&
                !s.isOtherDetail &&
                s.item_detail_id
            ) {
                used.add(s.item_detail_id);
            }
        });
        if (editingUid) {
            const editing = staged.find((s) => s.uid === editingUid);
            if (editing && editing.item_id === currentItemId && editing.item_detail_id) {
                used.delete(editing.item_detail_id);
            }
        }
        return used;
    };

    const stagedSummary = (s: StagedItem) => {
        const name = s.isOtherItem
            ? s.item_name || "New item"
            : items.find((i) => i.id === s.item_id)?.name || "Item";
        const detail = s.isOtherItem
            ? s.item_detail_description
            : s.isOtherDetail
            ? s.item_detail_description
            : itemDetails[s.item_id]?.find((d) => String(d.id) === s.item_detail_id)
                  ?.description || "";
        return { name, detail };
    };

    /* ============================================================
     * Render — modal-ready flex layout
     * ============================================================ */

    return (
        <form
            onSubmit={handleSubmit}
            className="flex h-full min-h-0 w-full flex-col overflow-hidden"
        >
            {/* ---------- Scrollable body ---------- */}
            <div className="min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden">
                {/* Intro */}
                <p className="text-xs text-muted-foreground">
                    Fill out an item, add it to the list, then submit all at once.
                </p>

                {/* Error banner */}
                {errors && Object.keys(errors).length > 0 && (
                    <div className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>Please fix the errors below before submitting.</span>
                    </div>
                )}

                {/* ---------- DRAFT FORM ---------- */}
                <section
                    id="draft-form"
                    className="min-w-0 space-y-3 rounded-lg border bg-card p-3"
                >
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">
                            {editingUid ? "Edit Item" : "New Item"}
                        </h3>
                        {editingUid && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs"
                                onClick={cancelEdit}
                            >
                                Cancel Edit
                            </Button>
                        )}
                    </div>

                    {/* Item + Detail */}
                    <div className="min-w-0 space-y-3">
                        <div className="min-w-0 space-y-1.5">
                            <Label className="text-xs">Item</Label>
                            <Select
                                value={draft.item_id}
                                onValueChange={(value) =>
                                    updateDraft("item_id", value ?? "")
                                }
                            >
                                <TruncatedSelectTrigger
                                    aria-invalid={!!errors?.item_id}
                                >
                                    <SelectValue placeholder="Select an item">
                                        {draft.isOtherItem
                                            ? "Others"
                                            : draft.item_id
                                            ? items.find((i) => i.id === draft.item_id)?.name
                                            : "Select an item"}
                                    </SelectValue>
                                </TruncatedSelectTrigger>
                                <SelectContent
                                    alignItemWithTrigger={false}
                                    sideOffset={4}
                                    className="animate-none! `w-(--anchor-width)` max-h-[min(300px,var(--available-height))] overflow-y-auto"
>
                                    {availableItems().map((item) => (
                                        <TruncatedSelectItem
                                            key={item.id}
                                            value={item.id}
                                        >
                                            {item.name}
                                        </TruncatedSelectItem>
                                    ))}
                                    <SelectItem value="others">
                                        Others (Create New Item)
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            <FieldError message={errors?.item_id?.[0]} />
                        </div>

                        {draft.item_id && !draft.isOtherItem && (
                            <div className="min-w-0 space-y-1.5">
                                <Label className="text-xs">Item Detail</Label>
                                {loadingDetails[draft.item_id] ? (
                                    <div className="flex items-center gap-2 rounded-md border p-2.5 text-xs text-muted-foreground">
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        Loading...
                                    </div>
                                ) : (
                                    <Select
                                        value={
                                            draft.isOtherDetail
                                                ? "others"
                                                : draft.item_detail_id
                                        }
                                        onValueChange={(value) =>
                                            updateDraft("item_detail_id", value ?? "")
                                        }
                                    >
                                        <TruncatedSelectTrigger
                                            aria-invalid={!!errors?.item_detail_id}
                                        >
                                            <SelectValue placeholder="Select item detail">
                                                {draft.isOtherDetail
                                                    ? "Others (Create New Detail)"
                                                    : draft.item_detail_id
                                                    ? itemDetails[draft.item_id]?.find(
                                                          (d) =>
                                                              String(d.id) ===
                                                              draft.item_detail_id
                                                      )?.description
                                                    : "Select item detail"}
                                            </SelectValue>
                                        </TruncatedSelectTrigger>
                                        <SelectContent alignItemWithTrigger={false} className="max-w-[calc(100vw-2rem)]">
                                            {itemDetails[draft.item_id] && (
                                                <>
                                                    {itemDetails[draft.item_id]
                                                        .filter((detail) => {
                                                            const used =
                                                                getUsedItemDetailIds(
                                                                    draft.item_id
                                                                );
                                                            if (
                                                                String(detail.id) ===
                                                                draft.item_detail_id
                                                            )
                                                                return true;
                                                            return !used.has(
                                                                String(detail.id)
                                                            );
                                                        })
                                                        .map((detail) => (
                                                            <TruncatedSelectItem
                                                                key={detail.id}
                                                                value={String(detail.id)}
                                                            >
                                                                {detail.description}
                                                            </TruncatedSelectItem>
                                                        ))}
                                                    <SelectItem value="others">
                                                        Others (Create New Detail)
                                                    </SelectItem>
                                                </>
                                            )}
                                        </SelectContent>
                                    </Select>
                                )}
                                <FieldError message={errors?.item_detail_id?.[0]} />
                            </div>
                        )}
                    </div>

                    {/* New item fields */}
                    {draft.isOtherItem && (
                        <div className="min-w-0 space-y-3 rounded-md border-l-2 border-muted bg-muted/10 p-2.5">
                            <h4 className="text-xs font-medium">New Item Details</h4>
                            <div className="min-w-0 space-y-3">
                                <div className="min-w-0 space-y-1.5">
                                    <Label className="text-xs">Item Name *</Label>
                                    <Input
                                        placeholder="Enter item name"
                                        value={draft.item_name}
                                        onChange={(e) =>
                                            updateDraft("item_name", e.target.value)
                                        }
                                        aria-invalid={!!errors?.item_name}
                                        maxLength={100}
                                    />
                                    <FieldError message={errors?.item_name?.[0]} />
                                </div>
                                <div className="min-w-0 space-y-1.5">
                                    <Label className="text-xs">Item Type *</Label>
                                    <Select
                                        value={draft.item_type}
                                        onValueChange={(value) =>
                                            updateDraft("item_type", value ?? "")
                                        }
                                    >
                                        <TruncatedSelectTrigger
                                            aria-invalid={!!errors?.item_type}
                                        >
                                            <SelectValue placeholder="Select item type">
                                                {draft.item_type || "Select item type"}
                                            </SelectValue>
                                        </TruncatedSelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="fixed">Fixed</SelectItem>
                                            <SelectItem value="consumable">
                                                Consumable
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FieldError message={errors?.item_type?.[0]} />
                                </div>
                                <div className="min-w-0 space-y-1.5">
                                    <Label className="text-xs">Unit *</Label>
                                    <Input
                                        placeholder="e.g., pcs, kg, box"
                                        value={draft.item_unit}
                                        onChange={(e) =>
                                            updateDraft("item_unit", e.target.value)
                                        }
                                        aria-invalid={!!errors?.item_unit}
                                        maxLength={20}
                                    />
                                    <FieldError message={errors?.item_unit?.[0]} />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* New detail description */}
                    {(draft.isOtherItem || draft.isOtherDetail) && (
                        <div className="min-w-0 space-y-1.5">
                            <Label className="text-xs">Description *</Label>
                            <Textarea
                                rows={2}
                                maxLength={255}
                                placeholder={
                                    draft.isOtherItem
                                        ? "Enter item description"
                                        : "Enter new detail description for this item"
                                }
                                value={draft.item_detail_description}
                                onChange={(e) =>
                                    updateDraft(
                                        "item_detail_description",
                                        e.target.value
                                    )
                                }
                                aria-invalid={!!errors?.item_detail_description}
                            />
                            <FieldError
                                message={errors?.item_detail_description?.[0]}
                            />
                        </div>
                    )}

                    {/* Quantity + Date — side by side on wider phones */}
                    <div className="grid min-w-0 grid-cols-[6rem_minmax(0,1fr)] gap-3">
                        <div className="min-w-0 space-y-1.5">
                            <Label className="text-xs">Quantity *</Label>
                            <Input
                                type="number"
                                min={1}
                                step={1}
                                placeholder="Qty"
                                value={draft.quantity}
                                onChange={(e) =>
                                    updateDraft("quantity", e.target.value)
                                }
                                aria-invalid={!!errors?.quantity}
                            />
                            <FieldError message={errors?.quantity?.[0]} />
                        </div>
                        <div className="min-w-0 space-y-1.5">
                            <Label className="text-xs">Needed Date</Label>
                            <div className="relative">
                                <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    type="date"
                                    min={new Date().toISOString().split("T")[0]}
                                    className="pl-9"
                                    value={draft.needed_at}
                                    onChange={(e) =>
                                        updateDraft("needed_at", e.target.value)
                                    }
                                />
                            </div>
                        </div>
                    </div>
                    <p className="-mt-2 text-[11px] text-muted-foreground">
                        Needed date defaults to one week from today.
                    </p>

                    {/* Reason */}
                    <div className="min-w-0 space-y-1.5">
                        <Label className="text-xs">Reason</Label>
                        <Textarea
                            rows={2}
                            maxLength={500}
                            placeholder="Why do you need this item?"
                            value={draft.reason}
                            onChange={(e) => updateDraft("reason", e.target.value)}
                        />
                    </div>

                    {/* Image */}
                    <div className="min-w-0 space-y-1.5">
                        <Label className="text-xs">Image (optional)</Label>
                        <ImagePicker
                            value={draft.image}
                            onChange={(file) => updateDraft("image", file)}
                        />
                        <FieldError message={errors?.image?.[0]} />
                    </div>

                    {/* Add to list */}
                    <Button
                        type="button"
                        className="w-full"
                        onClick={addToStaged}
                    >
                        <Plus className="mr-1.5 h-4 w-4" />
                        {editingUid ? "Save Changes" : "Add to List"}
                    </Button>
                </section>

                {/* ---------- STAGED LIST ---------- */}
                <section className="min-w-0 space-y-2">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">
                            Items to Submit ({staged.length})
                        </h3>
                        {staged.length > 0 && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs text-destructive"
                                onClick={() => {
                                    setStaged([]);
                                    if (editingUid) cancelEdit();
                                }}
                            >
                                Clear all
                            </Button>
                        )}
                    </div>

                    {staged.length === 0 ? (
                        <div className="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">
                            No items added yet.
                        </div>
                    ) : (
                        <ul className="min-w-0 space-y-2">
                            {staged.map((s, idx) => {
                                const { name, detail } = stagedSummary(s);
                                const isEditing = editingUid === s.uid;
                                return (
                                    <li
                                        key={s.uid}
                                        className={cn(
                                            "flex min-w-0 items-start gap-2.5 rounded-md border p-2.5",
                                            isEditing
                                                ? "border-primary bg-primary/5"
                                                : "bg-background"
                                        )}
                                    >
                                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold">
                                            {idx + 1}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex min-w-0 items-center gap-1.5">
                                                <p className="min-w-0 flex-1 truncate text-sm font-medium">
                                                    {name}
                                                </p>
                                                <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px]">
                                                    Qty {s.quantity}
                                                </span>
                                            </div>
                                            {detail && (
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {detail}
                                                </p>
                                            )}
                                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                Needed by {s.needed_at}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center -mr-1">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7"
                                                onClick={() => editStaged(s.uid)}
                                                disabled={submitting}
                                                aria-label={`Edit item ${idx + 1}`}
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7 text-destructive"
                                                onClick={() => removeStaged(s.uid)}
                                                disabled={submitting}
                                                aria-label={`Remove item ${idx + 1}`}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>
            </div>

            {/* ---------- Sticky footer (inside modal) ---------- */}
            <div className="shrink-0 border-t bg-background px-4 py-3">
                <div className="flex items-center gap-3">
                    <div className="text-xs text-muted-foreground">
                        {staged.length} item{staged.length === 1 ? "" : "s"}
                    </div>
                    <Button
                        type="submit"
                        className="flex-1"
                        disabled={submitting || staged.length === 0}
                    >
                        {submitting && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Submit Request
                    </Button>
                </div>
            </div>
        </form>
    );
}