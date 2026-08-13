import { useEffect, useState } from "react";
import { CalendarIcon, Loader2 } from "lucide-react";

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
    // For "others" case
    isOtherItem: boolean; // This is for "Others" in item selection
    isOtherDetail: boolean; // This is for "Others" in item detail selection
    item_name: string;
    item_type: string;
    item_unit: string;
    item_detail_description: string;
    // Regular fields
    quantity: string;
    neededAt: string;
    reason: string;
};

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

        // Always fetch fresh data, don't check cache
        setLoadingDetails(prev => ({
            ...prev,
            [itemId]: true,
        }));

        try {
            const response = await fetchItemDetails(itemId);

            setItemDetails(prev => ({
                ...prev,
                [itemId]: response.data.data ?? [],
            }));
        } catch (error) {
            console.error(error);
        } finally {
            setLoadingDetails(prev => ({
                ...prev,
                [itemId]: false,
            }));
        }
    }

    // New function to refresh item details for a specific item
    async function refreshItemDetails(itemId: string) {
        if (!itemId) return;
        
        try {
            const response = await fetchItemDetails(itemId);
            setItemDetails(prev => ({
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

        // Track which items had "Others" selected (created new items)
        const createdItemIds: string[] = [];
        const createdDetailIds: Record<string, string[]> = {};

        const payload: CreateRequest = {
            user_id: user!.id,
            emp_role: user!.active_role,
            items: requestItems.map((item, index) => {
                // Case 1: Both item and detail are "Others" (create new item + detail)
                if (item.isOtherItem) {
                    // Store that we created a new item for this index
                    // We'll use the index to track which items need refreshing
                    return {
                        item_name: item.item_name,
                        item_type: item.item_type,
                        item_unit: item.item_unit,
                        item_detail_description: item.item_detail_description,
                        quantity: Number(item.quantity),
                        reason: item.reason,
                        needed_at: item.neededAt || null,
                    };
                } 
                // Case 2: Item exists but detail is "Others" (create new detail for existing item)
                else if (item.isOtherDetail) {
                    // Store that we created a new detail for this item
                    if (!createdDetailIds[item.item_id]) {
                        createdDetailIds[item.item_id] = [];
                    }
                    createdDetailIds[item.item_id].push(item.item_detail_description);
                    
                    return {
                        item_id: item.item_id,
                        item_detail_description: item.item_detail_description,
                        quantity: Number(item.quantity),
                        reason: item.reason,
                        needed_at: item.neededAt || null,
                    };
                }
                // Case 3: Both item and detail exist
                else {
                    return {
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
            
            // Refresh items and details after successful submission
            await refreshData(createdDetailIds);
            
            setRequestItems([{ ...emptyItem }]);
        } catch (error) {
            const axiosError = error as AxiosError;
            
            if (axiosError.status === 422) {
                const responseData = axiosError.response?.data as { 
                    errors?: Record<string, string[]> 
                };
                
                if (responseData?.errors) {
                    console.log('Validation errors:', responseData.errors);
                    setErrors(responseData.errors);
                }
                
                const errorMessage = (axiosError.response?.data as { message?: string })?.message || 'Validation failed';
                toast.error(errorMessage);
            } else {
                const errorMessage = (axiosError.response?.data as { message?: string })?.message || 'An error occurred';
                toast.error(errorMessage);
            }
        } finally {
            setLoading(false);
        }
    }

    // New function to refresh data after submission
    async function refreshData(createdDetailIds: Record<string, string[]>) {
        // Refresh the items list first
        await getItems();
        
        // Refresh details for items that had new details added
        for (const itemId of Object.keys(createdDetailIds)) {
            await refreshItemDetails(itemId);
        }
    }

    const updateItem = (
        index: number,
        field: keyof RequestItem,
        value: string | boolean | null
    ) => {
        setRequestItems((prev) =>
            prev.map((item, i) => {
                if (i === index) {
                    const processedValue = value === null ? "" : value;
                    const updated = { ...item, [field]: processedValue };
                    
                    if (field === "item_id") {
                        updated.item_detail_id = "";
                        updated.isOtherItem = value === "others";
                        updated.isOtherDetail = false;
                        
                        if (value !== "others" && value !== "") {
                            // Always fetch fresh details when selecting an item
                            getItemDetails(value as string);
                        }
                    }
                    
                    if (field === "item_detail_id") {
                        updated.isOtherDetail = value === "others";
                        // Reset other detail fields when changing selection
                        if (value !== "others") {
                            updated.item_detail_description = "";
                        }
                    }
                    
                    return updated;
                }
                return item;
            })
        );
    };

    const addItem = () => {
        setRequestItems((prev) => [...prev, { ...emptyItem }]);
    };

    const removeItem = (index: number) => {
        setRequestItems((prev) => prev.filter((_, i) => i !== index));
    };

    const availableItems = (currentIndex: number) => {
        return items.filter((item) => item.id !== "others" && item.id !== "");
    };

    const getUsedItemDetailIds = (currentIndex: number, currentItemId: string) => {
        const usedDetailIds = new Set<string>();
        
        requestItems.forEach((item, index) => {
            if (index !== currentIndex && item.item_id === currentItemId && !item.isOtherItem && !item.isOtherDetail) {
                if (item.item_detail_id) {
                    usedDetailIds.add(item.item_detail_id);
                }
            }
        });
        
        return usedDetailIds;
    };

    return (
        <div className="mx-auto max-w-md p-4 pb-24">
            <div className="mb-6">
                <h1 className="text-2xl font-bold">Item Request</h1>
                <p className="text-sm text-muted-foreground">
                    Fill in the details below to submit your request.
                </p>
            </div>

            <form onSubmit={handleSubmit}>
                {requestItems.map((requestItem, index) => (
                    <Card key={index} className="mb-4">
                        <CardContent className="space-y-5 pt-6">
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
                                    <SelectTrigger className="w-full">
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
                                {errors?.[`items.${index}.item_id`] && (
                                    <p className="text-sm text-destructive">
                                        {errors[`items.${index}.item_id`][0]}
                                    </p>
                                )}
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
                                            value={requestItem.isOtherDetail ? "others" : requestItem.item_detail_id}
                                            onValueChange={(value) =>
                                                updateItem(index, "item_detail_id", value)
                                            }
                                        >
                                            <SelectTrigger className="w-full">
                                                <SelectValue placeholder="Select item detail">
                                                    {requestItem.isOtherDetail 
                                                        ? "Others (Create New Detail)"
                                                        : requestItem.item_detail_id
                                                            ? itemDetails[requestItem.item_id]
                                                                ?.find(
                                                                    detail =>
                                                                        String(detail.id) === requestItem.item_detail_id
                                                                )
                                                                ?.description
                                                            : "Select item detail"}
                                                </SelectValue>
                                            </SelectTrigger>

                                            <SelectContent>
                                                {itemDetails[requestItem.item_id] && (
                                                    <>
                                                        {itemDetails[requestItem.item_id]
                                                            .filter((detail) => {
                                                                const usedDetailIds = getUsedItemDetailIds(index, requestItem.item_id);
                                                                if (String(detail.id) === requestItem.item_detail_id) {
                                                                    return true;
                                                                }
                                                                return !usedDetailIds.has(String(detail.id));
                                                            })
                                                            .map((detail) => (
                                                                <SelectItem
                                                                    key={detail.id}
                                                                    value={String(detail.id)}
                                                                >
                                                                    {detail.description}
                                                                </SelectItem>
                                                            ))
                                                        }
                                                        <SelectItem key="detail-others" value="others">
                                                            Others (Create New Detail)
                                                        </SelectItem>
                                                    </>
                                                )}
                                            </SelectContent>
                                        </Select>
                                    )}

                                    {errors?.[`items.${index}.item_detail_id`] && (
                                        <p className="text-sm text-destructive">
                                            {errors[`items.${index}.item_detail_id`][0]}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* New Item Detail Fields (when "Others" is selected in detail) */}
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
                                                        updateItem(index, "item_name", e.target.value)
                                                    }
                                                />
                                                {errors?.[`items.${index}.item_name`] && (
                                                    <p className="text-sm text-destructive">
                                                        {errors[`items.${index}.item_name`][0]}
                                                    </p>
                                                )}
                                            </div>

                                            {/* Item Type - Changed to dropdown */}
                                            <div className="space-y-2">
                                                <Label>Item Type *</Label>
                                                <Select
                                                    value={requestItem.item_type}
                                                    onValueChange={(value) =>
                                                        updateItem(index, "item_type", value)
                                                    }
                                                >
                                                    <SelectTrigger className="w-full">
                                                        <SelectValue placeholder="Select item type">
                                                            {requestItem.item_type || "Select item type"}
                                                        </SelectValue>
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="fixed">Fixed</SelectItem>
                                                        <SelectItem value="consumable">Consumable</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                {errors?.[`items.${index}.item_type`] && (
                                                    <p className="text-sm text-destructive">
                                                        {errors[`items.${index}.item_type`][0]}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                <Label>Unit *</Label>
                                                <Input
                                                    placeholder="Enter unit (e.g., pcs, kg, box)"
                                                    value={requestItem.item_unit}
                                                    onChange={(e) =>
                                                        updateItem(index, "item_unit", e.target.value)
                                                    }
                                                />
                                                {errors?.[`items.${index}.item_unit`] && (
                                                    <p className="text-sm text-destructive">
                                                        {errors[`items.${index}.item_unit`][0]}
                                                    </p>
                                                )}
                                            </div>
                                        </>
                                    )}

                                    <div className="space-y-2">
                                        <Label>Description *</Label>
                                        <Textarea
                                            placeholder={requestItem.isOtherItem 
                                                ? "Enter item description" 
                                                : "Enter new detail description for this item"}
                                            value={requestItem.item_detail_description}
                                            onChange={(e) =>
                                                updateItem(
                                                    index,
                                                    "item_detail_description",
                                                    e.target.value
                                                )
                                            }
                                        />
                                        {errors?.[`items.${index}.item_detail_description`] && (
                                            <p className="text-sm text-destructive">
                                                {errors[`items.${index}.item_detail_description`][0]}
                                            </p>
                                        )}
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
                                />
                                {errors?.[`items.${index}.quantity`] && (
                                    <p className="text-sm text-destructive">
                                        {errors[`items.${index}.quantity`][0]}
                                    </p>
                                )}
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
                                />
                                {errors?.[`items.${index}.reason`] && (
                                    <p className="text-sm text-destructive">
                                        {errors[`items.${index}.reason`][0]}
                                    </p>
                                )}
                            </div>

                            {/* Needed Date */}
                            <div className="space-y-2">
                                <Label>Needed Date</Label>
                                <div className="relative">
                                    <CalendarIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        type="date"
                                        min={new Date().toISOString().split('T')[0]}
                                        className="pl-10"
                                        value={requestItem.neededAt}
                                        onChange={(e) =>
                                            updateItem(index, "neededAt", e.target.value)
                                        }
                                    />
                                </div>
                                {errors?.[`items.${index}.needed_at`] && (
                                    <p className="text-sm text-destructive">
                                        {errors[`items.${index}.needed_at`][0]}
                                    </p>
                                )}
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
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Submit Item Request
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}