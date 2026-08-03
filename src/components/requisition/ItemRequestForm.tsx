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
    isOther: boolean;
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
        isOther: false,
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
            // Make sure we're setting the items array correctly
            setItems(response.data || []);
        } catch (error) {
            console.error(error);
        }
    }

    async function getItemDetails(itemId: string) {
        if (!itemId || itemDetails[itemId]) return;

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

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);

        const payload: CreateRequest = {
            user_id: user!.id,
            emp_role: user!.active_role,
            items: requestItems.map((item) => {
                if (item.isOther) {
                    return {
                        item_detail_id: null,
                        item_name: item.item_name,
                        item_type: item.item_type,
                        item_unit: item.item_unit,
                        item_detail_description: item.item_detail_description,
                        quantity: Number(item.quantity),
                        reason: item.reason,
                        needed_at: item.neededAt || null,
                    };
                } else {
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
            setRequestItems([{ ...emptyItem }]);
        } catch (error) {
            const axiosError = error as AxiosError;
            if (axiosError.status === 422) {
                // @ts-expect-error
                setErrors(axiosError.response?.data.errors);
            } else {
                // @ts-expect-error
                toast.error(axiosError.response?.data.message);
            }
        } finally {
            setLoading(false);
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
                        updated.isOther = value === "others";
                        
                        if (value !== "others" && value !== "") {
                            getItemDetails(value as string);
                        }
                    }
                    
                    if (field === "isOther" && value === true) {
                        updated.item_detail_id = "";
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
        const selectedItemIds = requestItems
            .filter((_, index) => index !== currentIndex)
            .map((item) => item.item_id)
            .filter(id => id !== "others" && id !== "");

        return items.filter((item) => !selectedItemIds.includes(item.id));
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
                                            {requestItem.item_id === "others" 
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
                                            Others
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
                            {requestItem.item_id && requestItem.item_id !== "others" && (
                                <div className="space-y-2">
                                    <Label>Item Detail</Label>

                                    {loadingDetails[requestItem.item_id] ? (
                                        <div className="flex items-center gap-2 rounded-md border p-3 text-sm text-muted-foreground">
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Loading item details...
                                        </div>
                                    ) : (
                                        itemDetails[requestItem.item_id]?.length > 0 && (
                                            <Select
                                                value={requestItem.item_detail_id}
                                                onValueChange={(value) =>
                                                    updateItem(index, "item_detail_id", value)
                                                }
                                            >
                                                <SelectTrigger className="w-full">
                                                    <SelectValue placeholder="Select item detail">
                                                        {requestItem.item_detail_id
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
                                                    {itemDetails[requestItem.item_id].map((detail) => (
                                                        <SelectItem
                                                            key={detail.id}
                                                            value={String(detail.id)}
                                                        >
                                                            {detail.description}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        )
                                    )}

                                    {errors?.[`items.${index}.item_detail_id`] && (
                                        <p className="text-sm text-destructive">
                                            {errors[`items.${index}.item_detail_id`][0]}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* "Others" Fields */}
                            {requestItem.isOther && (
                                <div className="space-y-4 border-l-2 border-muted pl-4">
                                    <h4 className="text-sm font-medium">New Item Details</h4>
                                    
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

                                    <div className="space-y-2">
                                        <Label>Item Type *</Label>
                                        <Input
                                            placeholder="Enter item type"
                                            value={requestItem.item_type}
                                            onChange={(e) =>
                                                updateItem(index, "item_type", e.target.value)
                                            }
                                        />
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

                                    <div className="space-y-2">
                                        <Label>Description *</Label>
                                        <Textarea
                                            placeholder="Enter item description"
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