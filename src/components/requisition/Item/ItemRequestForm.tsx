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
    fetchSelectableJobOrders,
} from "@/services/requisition.service";

import type { Item, ItemDetail } from "@/types/requisition.type";
import type { JobOrderSummary } from "@/types/manufacturing.type";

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
import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
} from "@/components/ui/combobox";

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
    casket_request_id: string;
    quantity: string;
    needed_at: string;
    reason: string;
    image: File | null;
};

const MANUFACTURING_ROLES = ["carpenter", "painter", "designer"];

type DraftItem = Omit<StagedItem, "uid">;

/** ★ Normalize a description for duplicate checks */
const normalizeDesc = (s: string) => s.trim().toLowerCase();

const getDefaultNeededDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return date.toISOString().split("T")[0];
};

const jobOrderLabel = (job?: JobOrderSummary | null) => {
    if (!job) return "Job order";
    const identity = job.serial_num
        ? `${job.serial_num}`
        : `${job.id}`;
    return job.casket_name ? `${identity} · ${job.casket_name}` : identity;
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
    casket_request_id: "",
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
 * ImagePicker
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
 * TruncatedSelect helpers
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

/* ============================================================
 * Main component
 * ============================================================ */

export default function RequestForm({ onSuccess }: Props) {
    const { user } = useAuth();
    const userId = user?.id;
    const canLinkJobOrder = MANUFACTURING_ROLES.includes(
        user?.active_role ?? ""
    );

    const [items, setItems] = useState<Item[]>([]);
    const [itemDetails, setItemDetails] = useState<Record<string, ItemDetail[]>>({});
    const [loadingDetails, setLoadingDetails] = useState<Record<string, boolean>>({});
    const [jobOrders, setJobOrders] = useState<JobOrderSummary[]>([]);
    const [loadingJobOrders, setLoadingJobOrders] = useState(false);

    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState<Record<string, string[]> | null>(null);

    const [draft, setDraft] = useState<DraftItem>(emptyDraft());
    const [staged, setStaged] = useState<StagedItem[]>([]);
    const [editingUid, setEditingUid] = useState<string | null>(null);

    // ★ Per-staged-item server errors, keyed by uid.
    //   Backend returns "items.0.item_detail_id" → we translate to staged[0].uid.
    const [stagedErrors, setStagedErrors] = useState<Record<string, Record<string, string[]>>>({});

    // ★ Server-side top-level message (e.g. duplicate description summary)
    const [serverMessage, setServerMessage] = useState<string | null>(null);

    useEffect(() => {
        getItems();
    }, []);

    useEffect(() => {
        if (!userId || !canLinkJobOrder) return;

        let cancelled = false;

        async function loadJobOrders() {
            setLoadingJobOrders(true);
            try {
                const jobs = await fetchSelectableJobOrders(userId!);
                if (!cancelled) setJobOrders(jobs);
            } catch (error) {
                console.error(error);
                if (!cancelled) setJobOrders([]);
            } finally {
                if (!cancelled) setLoadingJobOrders(false);
            }
        }

        loadJobOrders();

        return () => {
            cancelled = true;
        };
    }, [userId, canLinkJobOrder]);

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
        setServerMessage(null);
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

    /**
     * ★ Returns true if the given description already exists in a staged
     *   item for the same parent item (excluding the one currently being
     *   edited).
     */
    const isDuplicateDescription = (
        itemId: string,
        description: string,
        excludeUid?: string | null
    ) => {
        const norm = normalizeDesc(description);
        if (!norm) return false;

        return staged.some((s) => {
            if (s.uid === excludeUid) return false;
            if (s.item_id !== itemId) return false;

            // Compare against the effective description of each staged item.
            let existing = "";
            if (s.isOtherItem || s.isOtherDetail) {
                existing = s.item_detail_description;
            } else {
                existing =
                    itemDetails[s.item_id]?.find(
                        (d) => String(d.id) === s.item_detail_id
                    )?.description ?? "";
            }
            return normalizeDesc(existing) === norm;
        });
    };

    const isDuplicateItemNameInStaged = (
        name: string,
        excludeUid?: string | null
    ): boolean => {
        const norm = normalizeDesc(name);
        if (!norm) return false;

        return staged.some((s) => {
            if (s.uid === excludeUid) return false;
            if (!s.isOtherItem) return false;
            return normalizeDesc(s.item_name) === norm;
        });
    };

    const isDescriptionInDatabase = (description: string): boolean => {
        const norm = normalizeDesc(description);
        if (!norm) return false;

        for (const details of Object.values(itemDetails)) {
            if (
                details.some((d) => normalizeDesc(d.description ?? "") === norm)
            ) {
                return true;
            }
        }
        return false;
    };

    const isItemNameInDatabase = (name: string): boolean => {
        const norm = normalizeDesc(name);
        if (!norm) return false;

        return items.some(
            (it) => it.id !== "others" && normalizeDesc(it.name ?? "") === norm
        );
    };

    const validateDraft = (): Record<string, string[]> | null => {
        const errs: Record<string, string[]> = {};

        if (!draft.isOtherItem && !draft.item_id) {
            errs.item_id = ["Please select an item."];
        }
        if (draft.isOtherItem) {
            if (!draft.item_name.trim()) {
                errs.item_name = ["Item name is required."];
            } else if (isDuplicateItemNameInStaged(draft.item_name, editingUid)) {
                errs.item_name = [
                    "This item name has already been added to the list.",
                ];
            } else if (isItemNameInDatabase(draft.item_name)) {
                errs.item_name = [
                    "This item name already exists. Pick it from the list instead.",
                ];
            }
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

        // ★ Client-side duplicate description guard
        //   Only applies when we have a description to compare (new item,
        //   new detail, or an existing detail being edited).
        if (draft.item_id && !errs.item_detail_description) {
            const effectiveDesc = draft.isOtherItem || draft.isOtherDetail
                ? draft.item_detail_description
                : itemDetails[draft.item_id]?.find(
                    (d) => String(d.id) === draft.item_detail_id
                )?.description ?? "";

            if (effectiveDesc) {
                // 1. Duplicate within the staged list (same parent item)
                if (isDuplicateDescription(draft.item_id, effectiveDesc, editingUid)) {
                    errs.item_detail_description = [
                        "This description has already been added to the list.",
                    ];
                }
                // 2. Duplicate against the database (creating a NEW detail)
                else if (
                    (draft.isOtherItem || draft.isOtherDetail) &&
                    isDescriptionInDatabase(effectiveDesc)
                ) {
                    errs.item_detail_description = [
                        "This description already exists. Pick it from the list instead.",
                    ];
                }
            }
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
        setServerMessage(null);

        const stagedItem: StagedItem = { ...draft, uid: makeUid() };

        if (editingUid) {
            setStaged((prev) =>
                prev.map((s) =>
                    s.uid === editingUid ? { ...stagedItem, uid: editingUid } : s
                )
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
        // ★ Clear any server error attached to that uid
        setStagedErrors((prev) => {
            const next = { ...prev };
            delete next[uid];
            return next;
        });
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
        setServerMessage(null);
        document
            .getElementById("draft-form")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const cancelEdit = () => {
        setEditingUid(null);
        setDraft(emptyDraft());
        setErrors(null);
    };

    /**
     * ★ Translate Laravel-style backend error keys into per-staged-item
     *   errors keyed by uid, plus grab a top-level message.
     *
     *   Backend keys look like:
     *     items.0.item_detail_id
     *     items.1.quantity
     *     items[0][item_detail_description]  (sometimes)
     */
    const mapBackendErrorsToStaged = (
        fieldErrors: Record<string, string[]>
    ): {
        perUid: Record<string, Record<string, string[]>>;
        unmatched: Record<string, string[]>;
    } => {
        const perUid: Record<string, Record<string, string[]>> = {};
        const unmatched: Record<string, string[]> = {};

        Object.entries(fieldErrors).forEach(([key, messages]) => {
            // Extract the index from "items.0.field" or "items[0][field]"
            const dotMatch = key.match(/^items\.(\d+)\.(.+)$/);
            const bracketMatch = key.match(/^items\[(\d+)\]\[(.+)\]$/);
            const match = dotMatch ?? bracketMatch;

            if (!match) {
                unmatched[key] = messages;
                return;
            }

            const index = Number(match[1]);
            const field = match[2];
            const stagedItem = staged[index];

            if (!stagedItem) {
                unmatched[key] = messages;
                return;
            }

            perUid[stagedItem.uid] ??= {};
            perUid[stagedItem.uid][field] = messages;
        });

        return { perUid, unmatched };
    };

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (staged.length === 0) {
            toast.error("Add at least one item before submitting.");
            return;
        }

        setSubmitting(true);
        setServerMessage(null);
        setStagedErrors({});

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
            if (canLinkJobOrder && item.casket_request_id)
                formData.append(
                    `${base}[casket_request_id]`,
                    item.casket_request_id
                );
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
                    // ★ Map backend keys → per-staged-item errors
                    const { perUid, unmatched } =
                        mapBackendErrorsToStaged(fieldErrors);

                    setStagedErrors(perUid);

                    // Anything we couldn't match to a staged item goes into
                    // the top banner.
                    if (Object.keys(unmatched).length > 0) {
                        setErrors(unmatched);
                    } else {
                        setErrors(null);
                    }

                    // ★ Show server message (e.g. duplicate description) in banner
                    if (responseData?.message) {
                        setServerMessage(responseData.message);
                    }

                    toast.error(
                        responseData?.message ||
                            "Please fix the highlighted items."
                    );
                } else {
                    const msg = responseData?.message || "Validation failed";
                    setServerMessage(msg);
                    toast.error(msg);
                }
            } else {
                const message =
                    (axiosError.response?.data as { message?: string })?.message ||
                    "An error occurred";
                setServerMessage(message);
                toast.error(message);
            }
        } finally {
            setSubmitting(false);
        }
    }

    /* Dropdown choices exclude wake items: those are dispatched through
       wake equipment, not requested through item requests. The unfiltered
       list is still kept for the duplicate-name guard below. */
    const availableItems = () =>
        items.filter(
            (item) =>
                item.id !== "others" && item.id !== "" && !item.is_wake_item
        );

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

    /* Combobox choices: server items plus the "Others" pseudo-item, and the
       still-available details for the currently selected item. */
    const itemChoices = [
        { id: "others", name: "Others (Create New Item)" },
        ...availableItems(),
    ];
    const selectedItem =
        itemChoices.find((item) => item.id === draft.item_id) ?? null;

    const detailChoices: { id: string; description: string }[] = [
        ...(itemDetails[draft.item_id] ?? [])
            .filter((detail) => {
                const used = getUsedItemDetailIds(draft.item_id);
                if (String(detail.id) === draft.item_detail_id) return true;
                return !used.has(String(detail.id));
            })
            .map((detail) => ({
                id: String(detail.id),
                description: detail.description,
            })),
        { id: "others", description: "Others (Create New Detail)" },
    ];
    const selectedDetail =
        detailChoices.find((detail) => detail.id === draft.item_detail_id) ??
        null;

    const stagedSummary = (s: StagedItem) => {
        const name = s.isOtherItem
            ? s.item_name || "New item"
            : items.find((i) => i.id === s.item_id)?.name || "Item";
        const detail = s.isOtherItem
            ? s.item_detail_description
            : s.isOtherDetail
            ? s.item_detail_description
            : itemDetails[s.item_id]?.find(
                  (d) => String(d.id) === s.item_detail_id
              )?.description || "";
        return { name, detail };
    };

    /** ★ Get a flat error message for a staged item (first field error). */
    const stagedItemError = (uid: string): string | null => {
        const errs = stagedErrors[uid];
        if (!errs) return null;
        const firstKey = Object.keys(errs)[0];
        return firstKey ? errs[firstKey][0] : null;
    };

    /* ============================================================
     * Render
     * ============================================================ */

    return (
        <form
            onSubmit={handleSubmit}
            className="flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden"
        >
            <div className="min-h-0 min-w-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto overscroll-contain">
                <p className="text-xs text-muted-foreground">
                    Fill out an item, add it to the list, then submit all at once.
                </p>

                {/* ★ Error banner — now includes the actual server message */}
                {/* {(serverMessage || (errors && Object.keys(errors).length > 0)) && (
                    <div className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <div className="min-w-0 flex-1 space-y-1">
                            <p className="font-medium">
                                {serverMessage ||
                                    "Please fix the errors below before submitting."}
                            </p>
                            {errors &&
                                Object.entries(errors).map(([key, msgs]) => (
                                    <p key={key} className="text-[11px]">
                                        • {msgs.join(", ")}
                                    </p>
                                ))}
                        </div>
                    </div>
                )} */}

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
                            <Combobox
                                items={itemChoices}
                                itemToStringValue={(item) => item.name}
                                value={selectedItem}
                                onValueChange={(next) =>
                                    updateDraft("item_id", next?.id ?? "")
                                }
                                autoHighlight
                            >
                                <ComboboxInput
                                    placeholder="Search or select an item"
                                    className="w-full"
                                    aria-invalid={!!errors?.item_id}
                                />
                                <ComboboxContent sideOffset={4}>
                                    <ComboboxEmpty>
                                        No item found.
                                    </ComboboxEmpty>
                                    <ComboboxList>
                                        {(item) => (
                                            <ComboboxItem
                                                key={item.id}
                                                value={item}
                                            >
                                                {item.name}
                                            </ComboboxItem>
                                        )}
                                    </ComboboxList>
                                </ComboboxContent>
                            </Combobox>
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
                                    <Combobox
                                        items={detailChoices}
                                        itemToStringValue={(detail) =>
                                            detail.description
                                        }
                                        value={selectedDetail}
                                        onValueChange={(next) =>
                                            updateDraft(
                                                "item_detail_id",
                                                next?.id ?? ""
                                            )
                                        }
                                        autoHighlight
                                    >
                                        <ComboboxInput
                                            placeholder="Search or select item detail"
                                            className="w-full"
                                            aria-invalid={
                                                !!errors?.item_detail_id
                                            }
                                        />
                                        <ComboboxContent sideOffset={4}>
                                            <ComboboxEmpty>
                                                No detail found.
                                            </ComboboxEmpty>
                                            <ComboboxList>
                                                {(detail) => (
                                                    <ComboboxItem
                                                        key={detail.id}
                                                        value={detail}
                                                    >
                                                        {detail.description}
                                                    </ComboboxItem>
                                                )}
                                            </ComboboxList>
                                        </ComboboxContent>
                                    </Combobox>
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

                    {/* Quantity + Date */}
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

                    {/* Job order link (manufacturing roles only) */}
                    {canLinkJobOrder && (
                        <div className="min-w-0 space-y-1.5">
                            <Label className="text-xs">Related Job Order</Label>
                            <Select
                                value={draft.casket_request_id || "none"}
                                onValueChange={(value) =>
                                    updateDraft(
                                        "casket_request_id",
                                        !value || value === "none" ? "" : value
                                    )
                                }
                                disabled={loadingJobOrders}
                            >
                                <TruncatedSelectTrigger
                                    aria-invalid={
                                        !!errors?.casket_request_id
                                    }
                                >
                                    <SelectValue
                                        placeholder={
                                            loadingJobOrders
                                                ? "Loading job orders..."
                                                : "Select a job order"
                                        }
                                    >
                                        {loadingJobOrders
                                            ? "Loading job orders..."
                                            : draft.casket_request_id
                                            ? jobOrderLabel(
                                                  jobOrders.find(
                                                      (job) =>
                                                          String(job.id) ===
                                                          draft.casket_request_id
                                                  )
                                              )
                                            : jobOrders.length === 0
                                            ? "No active job orders"
                                            : "No job order"}
                                    </SelectValue>
                                </TruncatedSelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">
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
                    <Button type="button" className="w-full" onClick={addToStaged}>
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
                                    setStagedErrors({});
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
                                const itemError = stagedItemError(s.uid); // ★
                                return (
                                    <li
                                        key={s.uid}
                                        className={cn(
                                            "flex min-w-0 items-start gap-2.5 rounded-md border p-2.5",
                                            itemError
                                                ? "border-destructive/60 bg-destructive/5"
                                                : isEditing
                                                ? "border-primary bg-primary/5"
                                                : ""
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
                                            {s.casket_request_id && (
                                                <p className="text-[11px] font-medium text-primary">
                                                    {jobOrderLabel(
                                                        jobOrders.find(
                                                            (job) =>
                                                                String(job.id) ===
                                                                s.casket_request_id
                                                        )
                                                    )}
                                                </p>
                                            )}

                                            {/* ★ Per-item backend error */}
                                            {itemError && (
                                                <p className="mt-1 flex items-start gap-1 text-[11px] font-medium text-destructive">
                                                    <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
                                                    {itemError}
                                                </p>
                                            )}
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

            {/* ---------- Sticky footer ---------- */}
            <div className="shrink-0 border-t mt-4 px-4 py-3">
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