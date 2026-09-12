import { useEffect, useState } from "react";
import { CalendarIcon, Loader2, AlertCircle } from "lucide-react";

import {
    createRequest,
    fetchItems,
    fetchItemDetails,
} from "@/services/requisition.service";

import type {
    Item,
    ItemDetail,
    CreateRequest,
} from "@/types/requisition.type";

import { toast } from "sonner";
import type { AxiosError } from "axios";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

type RequestItem = {
    item_id: string;
    item_detail_id: string;
    isOtherItem: boolean;
    isOtherDetail: boolean;
    item_name: string;
    item_type: string;
    item_unit: string;
    item_detail_description: string;
    quantity: string;
    neededAt: string;
    reason: string;
};

/** Maps a state field name to the key the backend uses for errors */
const backendFieldName = (field: keyof RequestItem): string =>
    field === "neededAt" ? "needed_at" : field;

/** Small reusable inline error text */
function FieldError({ message }: { message?: string }) {
    if (!message) return null;
    return (
        <p className="text-sm font-medium text-destructive" role="alert">
            {message}
        </p>
    );
}

export default function RequestForm() {
    const { user } = useAuth();

    const [items, setItems] = useState<Item[]>([]);
    const [itemDetails, setItemDetails] = useState<Record<string, ItemDetail[]>>({});
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string[]> | null>(null);
    const [loadingDetails, setLoadingDetails] = useState<Record<string, boolean>>({});

    const emptyItem: RequestItem = {
        item_id: "",
        item_detail_id: "",
        isOtherItem: false,
        isOtherDetail: false,
        item_name: "",
        item_type: "",
        item_unit: "",
        item_detail_description: "",
        quantity: "",
        neededAt: "",
        reason: "",
    };

    const [requestItems, setRequestItems] = useState<RequestItem[]>([{ ...emptyItem }]);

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

        setLoadingDetails((prev) => ({
            ...prev,
            [itemId]: true,
        }));

        try {
            const response = await fetchItemDetails(itemId);
            setItemDetails((prev) => ({
                ...prev,
                [itemId]: response.data.data ?? [],
            }));
        } catch (error) {
            console.error(error);
        } finally {
            setLoadingDetails((prev) => ({
                ...prev,
                [itemId]: false,
            }));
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

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);

        const createdDetailIds: Record<string, string[]> = {};

        const payload: CreateRequest = {
            user_id: user!.id,
            emp_role: user!.active_role,
            items: requestItems.map((item) => {
                if (item.isOtherItem) {
                    return {
                        is_new_item: true,
                        item_name: item.item_name,
                        item_type: item.item_type,
                        item_unit: item.item_unit,
                        item_detail_description: item.item_detail_description,
                        quantity: Number(item.quantity),
                        reason: item.reason,
                        needed_at: item.neededAt || null,
                    };
                } else if (item.isOtherDetail) {
                    if (!createdDetailIds[item.item_id]) {
                        createdDetailIds[item.item_id] = [];
                    }
                    createdDetailIds[item.item_id].push(item.item_detail_description);

                    return {
                        is_new_item: false,
                        item_id: item.item_id,
                        item_detail_description: item.item_detail_description,
                        quantity: Number(item.quantity),
                        reason: item.reason,
                        needed_at: item.neededAt || null,
                    };
                } else {
                    return {
                        is_new_item: false,
                        item_id: item.item_id || null,
                        item_detail_id: item.item_detail_id || null,
                        quantity: Number(item.quantity),
                        reason: item.reason,
                        needed_at: item.neededAt || null,
                    };
                }
            }),
        };

        try {
            const response = await createRequest(payload);
            toast.success(response.message);
            setErrors(null);

            await refreshData(createdDetailIds);

            setRequestItems([{ ...emptyItem }]);
        } catch (error) {
            const axiosError = error as AxiosError;

            if (axiosError.status === 422) {
                const responseData = axiosError.response?.data as {
                    errors?: Record<string, string[]>;
                    message?: string;
                };

                const fieldErrors = responseData?.errors;
                const hasFieldErrors = !!fieldErrors && Object.keys(fieldErrors).length > 0;

                if (hasFieldErrors) {
                    setErrors(fieldErrors);
                    // No toast — inline errors are enough
                } else {
                    // Nothing to render inline → fall back to toast
                    toast.error(responseData?.message || "Validation failed");
                }
            } else {
                const errorMessage =
                    (axiosError.response?.data as { message?: string })?.message ||
                    "An error occurred";
                toast.error(errorMessage);
            }
        } finally {
            setLoading(false);
        }
    }

    async function refreshData(createdDetailIds: Record<string, string[]>) {
        await getItems();

        for (const itemId of Object.keys(createdDetailIds)) {
            await refreshItemDetails(itemId);
        }
    }

    /** Clears the error entry for a single field */
    const clearFieldError = (index: number, field: keyof RequestItem) => {
        setErrors((prev) => {
            if (!prev) return prev;
            const key = `items.${index}.${backendFieldName(field)}`;
            if (!prev[key]) return prev;
            const next = { ...prev };
            delete next[key];
            return Object.keys(next).length ? next : null;
        });
    };

   const updateItem = (
    index: number,
    field: keyof RequestItem,
    value: string | boolean | null
) => {
    clearFieldError(index, field);

    setRequestItems((prev) =>
        prev.map((item, i) => {
            if (i !== index) return item;

            const processedValue = value === null ? "" : value;
            const updated = { ...item, [field]: processedValue };

            if (field === "item_id") {
                updated.item_detail_id = "";
                updated.isOtherItem = value === "others";
                updated.isOtherDetail = false;

                // If not on "Others", clear new-item errors
                if (value !== "others") {
                    setErrors((prev) => {
                        if (!prev) return prev;
                        const next = { ...prev };
                        ["item_name", "item_type", "item_unit"].forEach((f) => {
                            delete next[`items.${index}.${f}`];
                        });
                        // 👇 also clear item_detail_description — it's now hidden
                        // (the user has to pick a detail instead)
                        delete next[`items.${index}.item_detail_description`];
                        return Object.keys(next).length ? next : null;
                    });
                }

                if (value !== "others" && value !== "") {
                    getItemDetails(value as string);
                }
            }

            if (field === "item_detail_id") {
                updated.isOtherDetail = value === "others";
                if (value !== "others") {
                    updated.item_detail_description = "";
                    // Clear the error since the description field is hidden
                    setErrors((prev) => {
                        if (!prev) return prev;
                        const next = { ...prev };
                        delete next[`items.${index}.item_detail_description`];
                        return Object.keys(next).length ? next : null;
                    });
                }
            }

            return updated;
        })
    );
};

    const addItem = () => {
        setRequestItems((prev) => [...prev, { ...emptyItem }]);
    };

    const removeItem = (index: number) => {
        setRequestItems((prev) => prev.filter((_, i) => i !== index));
        // Also drop any errors belonging to this index
        setErrors((prev) => {
            if (!prev) return prev;
            const next: Record<string, string[]> = {};
            Object.entries(prev).forEach(([key, val]) => {
                const match = key.match(/^items\.(\d+)\.(.+)$/);
                if (!match) {
                    next[key] = val;
                    return;
                }
                const idx = Number(match[1]);
                if (idx === index) return; // drop
                if (idx > index) {
                    next[`items.${idx - 1}.${match[2]}`] = val;
                } else {
                    next[key] = val;
                }
            });
            return Object.keys(next).length ? next : null;
        });
    };

    const availableItems = (_currentIndex: number) => {
        return items.filter((item) => item.id !== "others" && item.id !== "");
    };

    const getUsedItemDetailIds = (currentIndex: number, currentItemId: string) => {
        const usedDetailIds = new Set<string>();

        requestItems.forEach((item, index) => {
            if (
                index !== currentIndex &&
                item.item_id === currentItemId &&
                !item.isOtherItem &&
                !item.isOtherDetail
            ) {
                if (item.item_detail_id) {
                    usedDetailIds.add(item.item_detail_id);
                }
            }
        });

        return usedDetailIds;
    };

    return (
        <div className="mx-auto max-w-md pb-24">
            <div className="mb-6">
                <h1 className="text-2xl font-bold">Item Request</h1>
                <p className="text-sm text-muted-foreground">
                    Fill in the details below to submit your request.
                </p>
            </div>

            {/* Summary banner when validation failed */}
            {errors && Object.keys(errors).length > 0 && (
                <div className="mb-4 flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>Please fix the errors below before submitting.</span>
                </div>
            )}

            <form onSubmit={handleSubmit}>
                {requestItems.map((requestItem, index) => (
                    <Card key={index} className="mb-4">
                        <CardContent className="space-y-5">
                            <div className="flex items-center justify-between">
                                <h3 className="font-semibold">Item #{index + 1}</h3>
                                {requestItems.length > 1 && (
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => removeItem(index)}
                                    >
                                        Remove
                                    </Button>
                                )}
                            </div>

                            {/* Item Selection */}
                            <div className="space-y-2">
                                <Label>Item</Label>
                                <Select
                                    value={requestItem.item_id}
                                    onValueChange={(value) =>
                                        updateItem(index, "item_id", value ?? "")
                                    }
                                >
                                    <SelectTrigger
                                        className="w-full"
                                        aria-invalid={!!errors?.[`items.${index}.item_id`]}
                                    >
                                        <SelectValue placeholder="Select an item">
                                            {requestItem.isOtherItem
                                                ? "Others"
                                                : requestItem.item_id
                                                ? items.find((item) => item.id === requestItem.item_id)?.name
                                                : "Select an item"}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {availableItems(index).map((item) => (
                                            <SelectItem key={item.id} value={item.id}>
                                                {item.name}
                                            </SelectItem>
                                        ))}
                                        <SelectItem key="others" value="others">
                                            Others (Create New Item)
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                                <FieldError
                                    message={errors?.[`items.${index}.item_id`]?.[0]}
                                />
                            </div>

                            {/* Item Detail Selection */}
                            {requestItem.item_id && !requestItem.isOtherItem && (
                                <div className="space-y-2">
                                    <Label>Item Detail</Label>

                                    {loadingDetails[requestItem.item_id] ? (
                                        <div className="flex items-center gap-2 rounded-md border p-3 text-sm text-muted-foreground">
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Loading item details...
                                        </div>
                                    ) : (
                                        <Select
                                            value={
                                                requestItem.isOtherDetail
                                                    ? "others"
                                                    : requestItem.item_detail_id
                                            }
                                            onValueChange={(value) =>
                                                updateItem(index, "item_detail_id", value)
                                            }
                                        >
                                            <SelectTrigger
                                                className="w-full"
                                                aria-invalid={
                                                    !!errors?.[`items.${index}.item_detail_id`]
                                                }
                                            >
                                                <SelectValue placeholder="Select item detail">
                                                    {requestItem.isOtherDetail
                                                        ? "Others (Create New Detail)"
                                                        : requestItem.item_detail_id
                                                        ? itemDetails[requestItem.item_id]?.find(
                                                              (detail) =>
                                                                  String(detail.id) ===
                                                                  requestItem.item_detail_id
                                                          )?.description
                                                        : "Select item detail"}
                                                </SelectValue>
                                            </SelectTrigger>

                                            <SelectContent>
                                                {itemDetails[requestItem.item_id] && (
                                                    <>
                                                        {itemDetails[requestItem.item_id]
                                                            .filter((detail) => {
                                                                const usedDetailIds =
                                                                    getUsedItemDetailIds(
                                                                        index,
                                                                        requestItem.item_id
                                                                    );
                                                                if (
                                                                    String(detail.id) ===
                                                                    requestItem.item_detail_id
                                                                ) {
                                                                    return true;
                                                                }
                                                                return !usedDetailIds.has(
                                                                    String(detail.id)
                                                                );
                                                            })
                                                            .map((detail) => (
                                                                <SelectItem
                                                                    key={detail.id}
                                                                    value={String(detail.id)}
                                                                >
                                                                    {detail.description}
                                                                </SelectItem>
                                                            ))}
                                                        <SelectItem
                                                            key="detail-others"
                                                            value="others"
                                                        >
                                                            Others (Create New Detail)
                                                        </SelectItem>
                                                    </>
                                                )}
                                            </SelectContent>
                                        </Select>
                                    )}

                                    <FieldError
                                        message={
                                            errors?.[`items.${index}.item_detail_id`]?.[0]
                                        }
                                    />
                                </div>
                            )}

                            {/* New Item Detail Fields (when "Others" is selected) */}
                            {(requestItem.isOtherItem || requestItem.isOtherDetail) && (
                                <div className="space-y-4 border-l-2 border-muted pl-4">
                                    <h4 className="text-sm font-medium">
                                        {requestItem.isOtherItem
                                            ? "New Item Details"
                                            : "New Item Detail Description"}
                                    </h4>

                                    {requestItem.isOtherItem && (
                                        <>
                                            <div className="space-y-2">
                                                <Label>Item Name *</Label>
                                                <Input
                                                    placeholder="Enter item name"
                                                    value={requestItem.item_name}
                                                    onChange={(e) =>
                                                        updateItem(
                                                            index,
                                                            "item_name",
                                                            e.target.value
                                                        )
                                                    }
                                                    aria-invalid={
                                                        !!errors?.[`items.${index}.item_name`]
                                                    }
                                                />
                                                <FieldError
                                                    message={
                                                        errors?.[`items.${index}.item_name`]?.[0]
                                                    }
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label>Item Type *</Label>
                                                <Select
                                                    value={requestItem.item_type}
                                                    onValueChange={(value) =>
                                                        updateItem(
                                                            index,
                                                            "item_type",
                                                            value
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger
                                                        className="w-full"
                                                        aria-invalid={
                                                            !!errors?.[
                                                                `items.${index}.item_type`
                                                            ]
                                                        }
                                                    >
                                                        <SelectValue placeholder="Select item type">
                                                            {requestItem.item_type ||
                                                                "Select item type"}
                                                        </SelectValue>
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="fixed">
                                                            Fixed
                                                        </SelectItem>
                                                        <SelectItem value="consumable">
                                                            Consumable
                                                        </SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FieldError
                                                    message={
                                                        errors?.[`items.${index}.item_type`]?.[0]
                                                    }
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label>Unit *</Label>
                                                <Input
                                                    placeholder="Enter unit (e.g., pcs, kg, box)"
                                                    value={requestItem.item_unit}
                                                    onChange={(e) =>
                                                        updateItem(
                                                            index,
                                                            "item_unit",
                                                            e.target.value
                                                        )
                                                    }
                                                    aria-invalid={
                                                        !!errors?.[`items.${index}.item_unit`]
                                                    }
                                                />
                                                <FieldError
                                                    message={
                                                        errors?.[`items.${index}.item_unit`]?.[0]
                                                    }
                                                />
                                            </div>
                                        </>
                                    )}

                                    <div className="space-y-2">
                                        <Label>Description *</Label>
                                        <Textarea
                                            placeholder={
                                                requestItem.isOtherItem
                                                    ? "Enter item description"
                                                    : "Enter new detail description for this item"
                                            }
                                            value={requestItem.item_detail_description}
                                            onChange={(e) =>
                                                updateItem(
                                                    index,
                                                    "item_detail_description",
                                                    e.target.value
                                                )
                                            }
                                            aria-invalid={
                                                !!errors?.[
                                                    `items.${index}.item_detail_description`
                                                ]
                                            }
                                        />
                                        <FieldError
                                            message={
                                                errors?.[
                                                    `items.${index}.item_detail_description`
                                                ]?.[0]
                                            }
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Quantity */}
                            <div className="space-y-2">
                                <Label>Quantity *</Label>
                                <Input
                                    type="number"
                                    min={1}
                                    step={1}
                                    placeholder="Enter quantity"
                                    value={requestItem.quantity}
                                    onChange={(e) =>
                                        updateItem(index, "quantity", e.target.value)
                                    }
                                    aria-invalid={
                                        !!errors?.[`items.${index}.quantity`]
                                    }
                                />
                                <FieldError
                                    message={errors?.[`items.${index}.quantity`]?.[0]}
                                />
                            </div>

                            {/* Reason */}
                            <div className="space-y-2">
                                <Label>Reason</Label>
                                <Textarea
                                    placeholder="Why do you need this item?"
                                    value={requestItem.reason}
                                    onChange={(e) =>
                                        updateItem(index, "reason", e.target.value)
                                    }
                                    aria-invalid={!!errors?.[`items.${index}.reason`]}
                                />
                                <FieldError
                                    message={errors?.[`items.${index}.reason`]?.[0]}
                                />
                            </div>

                            {/* Needed Date */}
                            <div className="space-y-2">
                                <Label>Needed Date</Label>
                                <div className="relative">
                                    <CalendarIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        type="date"
                                        min={new Date().toISOString().split("T")[0]}
                                        className="pl-10"
                                        value={requestItem.neededAt}
                                        onChange={(e) =>
                                            updateItem(
                                                index,
                                                "neededAt",
                                                e.target.value
                                            )
                                        }
                                        aria-invalid={
                                            !!errors?.[`items.${index}.needed_at`]
                                        }
                                    />
                                </div>
                                <FieldError
                                    message={errors?.[`items.${index}.needed_at`]?.[0]}
                                />
                            </div>
                        </CardContent>
                    </Card>
                ))}

                <Button
                    type="button"
                    variant="outline"
                    className="mb-6 w-full"
                    onClick={addItem}
                    disabled={loading}
                >
                    + Add Another Item
                </Button>

                {/* Sticky Submit Button */}
                <div className="fixed bottom-16 left-0 right-0 border-t bg-background p-4">
                    <div className="mx-auto max-w-md">
                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Submit Item Request
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}