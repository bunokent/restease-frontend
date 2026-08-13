import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
    Loader2,
    Trash2,
    Plus,
} from "lucide-react";

import type { Item, ItemDetail } from "@/types/requisition.type";
import { fetchItems, fetchItemDetails } from "@/services/requisition.service";
import { Card, CardContent } from "@/components/ui/card";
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

type EditableItem = {
    id?: string | number;
    item_id: string;
    item_detail_id: string;
    quantity: number;
    reason: string;
    needed_at: string | null;
    isNew?: boolean;
    tempId?: string;
    isOtherItem?: boolean;
    isOtherDetail?: boolean;
    item_name?: string;
    item_type?: string;
    item_unit?: string;
    item_detail_description?: string;
};

interface Props {
    items: any[];
    editedItems: EditableItem[];
    setEditedItems: React.Dispatch<React.SetStateAction<EditableItem[]>>;
}

export default function RequestItemsEdit({
    items,
    editedItems,
    setEditedItems,
}: Props) {
    const [allItems, setAllItems] = useState<Item[]>([]);
    const [itemDetails, setItemDetails] = useState<Record<string, ItemDetail[]>>({});
    const [loadingItems, setLoadingItems] = useState(false);
    const [loadingDetails, setLoadingDetails] = useState<Record<string, boolean>>({});
    const [isInitializing, setIsInitializing] = useState(false);

    // Get today date for validation
    const getTodayDate = () => {
        const today = new Date();
        return today.toISOString().split('T')[0];
    };

    // Fetch items when component mounts
    useEffect(() => {
        fetchAllItems();
    }, []);

    // Fetch details when items are initialized
    useEffect(() => {
        if (editedItems.length > 0) {
            const itemIdsToFetch = [...new Set(
                editedItems
                    .filter(item => item.item_id && !item.isOtherItem)
                    .map(item => item.item_id)
            )];

            itemIdsToFetch.forEach(itemId => {
                if (itemId && !itemDetails[itemId]) {
                    fetchItemDetailsForItem(itemId);
                }
            });
        }
    }, [editedItems]);
    

    // Initialize edited items
    useEffect(() => {
        if (items.length > 0 && editedItems.length === 0) {
            setIsInitializing(true);
            const initialItems = items.map((item) => {
                let itemId = "";
                
                // Get the item_id from the nested structure
                if (item.item && item.item.id) {
                    // @ts-ignore
                    if (item.item.item_id) {
                        // @ts-ignore
                        itemId = item.item.item_id;
                    }
                }

                // IMPORTANT: Get the request_item_id from the item
                // The ID is directly on the item object as 'id'
                const requestItemId = item.id; // This is the request_item_id

                console.log('Initializing item:', {
                    requestItemId,
                    itemId,
                    item_detail_id: item.item_detail_id,
                    quantity: item.quantity
                });

                return {
                    id: requestItemId, // Store the request_item_id
                    item_id: itemId,
                    item_detail_id: item.item_detail_id ? String(item.item_detail_id) : "",
                    quantity: Number(item.quantity),
                    reason: item.reason || "",
                    needed_at: item.needed_at ? item.needed_at.split(' ')[0] : null,
                    isOtherItem: false,
                    isOtherDetail: false,
                };
            });

            setEditedItems(initialItems);

            initialItems.forEach(editedItem => {
                if (editedItem.item_id) {
                    fetchItemDetailsForItem(editedItem.item_id);
                }
            });
            
            setIsInitializing(false);
        }
    }, [items]);

    async function fetchAllItems() {
        try {
            setLoadingItems(true);
            const response = await fetchItems();
            setAllItems(response.data || []);
        } catch (error) {
            console.error("Failed to fetch items:", error);
            toast.error("Failed to load items");
        } finally {
            setLoadingItems(false);
        }
    }

    async function fetchItemDetailsForItem(itemId: string) {
        if (!itemId) return;
        if (loadingDetails[itemId] || itemDetails[itemId]) return;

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
            console.error("Failed to fetch item details:", error);
            toast.error("Failed to load item details");
        } finally {
            setLoadingDetails(prev => ({
                ...prev,
                [itemId]: false,
            }));
        }
    }

    const handleUpdateItem = (
        index: number,
        field: keyof EditableItem,
        value: string | number | boolean | null
    ) => {
        setEditedItems((prev) =>
            prev.map((item, i) => {
                if (i === index) {
                    const processedValue = value === null ? "" : value;
                    const updated = { ...item, [field]: processedValue };
                    
                    if (field === "item_id") {
                        updated.item_detail_id = "";
                        updated.isOtherItem = value === "others";
                        updated.isOtherDetail = false;
                        
                        if (value !== "others" && value !== "") {
                            setItemDetails(prevDetails => ({
                                ...prevDetails,
                                [value as string]: prevDetails[value as string] || []
                            }));
                            fetchItemDetailsForItem(value as string);
                        }
                    }
                    
                    if (field === "item_detail_id") {
                        updated.isOtherDetail = value === "others";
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

    const handleAddItem = () => {
        setEditedItems((prev) => [
            ...prev,
            {
                id: undefined,
                item_id: "",
                item_detail_id: "",
                quantity: 1,
                reason: "",
                needed_at: null,
                isNew: true,
                tempId: `temp-${Date.now()}`,
                isOtherItem: false,
                isOtherDetail: false,
                item_name: "",
                item_type: "",
                item_unit: "",
                item_detail_description: "",
            },
        ]);
    };

    const handleRemoveItem = (index: number) => {
        setEditedItems((prev) => prev.filter((_, i) => i !== index));
    };

    const getUsedItemDetailIds = (currentIndex: number, currentItemId: string) => {
        const usedDetailIds = new Set<string>();
        
        editedItems.forEach((item, index) => {
            if (index !== currentIndex && item.item_id === currentItemId && !item.isOtherItem && !item.isOtherDetail) {
                if (item.item_detail_id) {
                    usedDetailIds.add(item.item_detail_id);
                }
            }
        });
        
        return usedDetailIds;
    };

    const getItemDetailDescription = (itemId: string, detailId: string) => {
        if (!itemId || !detailId) return detailId;
        const details = itemDetails[itemId] || [];
        const detail = details.find(d => String(d.id) === detailId);
        return detail?.description || detailId;
    };

    // Handle quantity input - improved for mobile
    const handleQuantityChange = (index: number, value: string) => {
        // Allow empty string for mobile users to type new number
        if (value === '') {
            handleUpdateItem(index, "quantity", 0);
            return;
        }
        
        const numValue = parseInt(value);
        if (!isNaN(numValue) && numValue >= 0) {
            handleUpdateItem(index, "quantity", numValue);
        }
    };

    // Handle blur to ensure quantity is at least 1
    const handleQuantityBlur = (index: number, currentValue: number) => {
        if (currentValue < 1) {
            handleUpdateItem(index, "quantity", 1);
        }
    };

    // Validate needed_at date (must be today or future)
    const validateNeededDate = (date: string) => {
        if (!date) return true;
        
        const selectedDate = new Date(date);
        const today = new Date();
        
        // Reset time to midnight for comparison
        selectedDate.setHours(0, 0, 0, 0);
        today.setHours(0, 0, 0, 0);
        
        return selectedDate >= today;
    };

    const renderEditableItem = (item: EditableItem, index: number) => {
        const description = getItemDetailDescription(item.item_id, item.item_detail_id);
        const hasDetails = itemDetails[item.item_id] && itemDetails[item.item_id].length > 0;
        const isLoading = loadingDetails[item.item_id];

        return (
            <Card key={item.id || item.item_detail_id || index}>
                <CardContent className="space-y-4 p-4">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 space-y-2">
                            <Label>Item</Label>
                            {loadingItems ? (
                                <div className="flex items-center gap-2 rounded-md border p-2 text-sm text-muted-foreground">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Loading items...
                                </div>
                            ) : (
                                <Select
                                    value={item.isOtherItem ? "others" : item.item_id}
                                    onValueChange={(value) =>
                                        handleUpdateItem(index, "item_id", value)
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select an item">
                                            {item.isOtherItem 
                                                ? "Others (Create New Item)"
                                                : item.item_id 
                                                    ? allItems.find((i) => i.id === item.item_id)?.name 
                                                    : "Select an item"}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {allItems.map((i) => (
                                            <SelectItem key={i.id} value={i.id}>
                                                {i.name}
                                            </SelectItem>
                                        ))}
                                        <SelectItem value="others">
                                            Others (Create New Item)
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        </div>
                        
                        <div className="w-24 space-y-2">
                            <Label>Qty</Label>
                            <Input
                                type="number"
                                min={0}
                                value={item.quantity === 0 ? '' : item.quantity}
                                placeholder="0"
                                onChange={(e) =>
                                    handleQuantityChange(index, e.target.value)
                                }
                                onBlur={() =>
                                    handleQuantityBlur(index, item.quantity)
                                }
                            />
                        </div>

                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="mt-6"
                            onClick={() => handleRemoveItem(index)}
                        >
                            <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                    </div>

                    {/* Item Detail Selection */}
                    {item.item_id && !item.isOtherItem && (
                        <div className="space-y-2">
                            <Label>Item Detail</Label>
                            {isLoading && !hasDetails ? (
                                <div className="flex items-center gap-2 rounded-md border p-2 text-sm text-muted-foreground">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Loading item details...
                                </div>
                            ) : (
                                <Select
                                    value={item.isOtherDetail ? "others" : item.item_detail_id}
                                    onValueChange={(value) =>
                                        handleUpdateItem(index, "item_detail_id", value)
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select item detail">
                                            {item.isOtherDetail 
                                                ? "Others (Create New Detail)"
                                                : item.item_detail_id
                                                    ? description
                                                    : "Select item detail"}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {hasDetails ? (
                                            <>
                                                {itemDetails[item.item_id]
                                                    .filter((detail) => {
                                                        const usedDetailIds = getUsedItemDetailIds(index, item.item_id);
                                                        if (String(detail.id) === item.item_detail_id) {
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
                                                <SelectItem value="others">
                                                    Others (Create New Detail)
                                                </SelectItem>
                                            </>
                                        ) : (
                                            <SelectItem value="no-details" disabled>
                                                No details available
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        </div>
                    )}

                    {/* New Item/Detail Fields */}
                    {(item.isOtherItem || item.isOtherDetail) && (
                        <div className="space-y-4 border-l-2 border-muted pl-4">
                            <h4 className="text-sm font-medium">
                                {item.isOtherItem 
                                    ? "New Item Details" 
                                    : "New Item Detail Description"}
                            </h4>
                            
                            {item.isOtherItem && (
                                <>
                                    <div className="space-y-2">
                                        <Label>Item Name *</Label>
                                        <Input
                                            placeholder="Enter item name"
                                            value={item.item_name || ""}
                                            onChange={(e) =>
                                                handleUpdateItem(index, "item_name", e.target.value)
                                            }
                                        />
                                    </div>

                                    {/* Updated: Item Type as Dropdown */}
                                    <div className="space-y-2">
                                        <Label>Item Type *</Label>
                                        <Select
                                            value={item.item_type || ""}
                                            onValueChange={(value) =>
                                                handleUpdateItem(index, "item_type", value)
                                            }
                                        >
                                            <SelectTrigger className="w-full">
                                                <SelectValue placeholder="Select item type">
                                                    {item.item_type || "Select item type"}
                                                </SelectValue>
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
                                            placeholder="Enter unit (e.g., pcs, kg, box)"
                                            value={item.item_unit || ""}
                                            onChange={(e) =>
                                                handleUpdateItem(index, "item_unit", e.target.value)
                                            }
                                        />
                                    </div>
                                </>
                            )}

                            <div className="space-y-2">
                                <Label>Description *</Label>
                                <Textarea
                                    placeholder={item.isOtherItem 
                                        ? "Enter item description" 
                                        : "Enter new detail description for this item"}
                                    value={item.item_detail_description || ""}
                                    onChange={(e) =>
                                        handleUpdateItem(
                                            index,
                                            "item_detail_description",
                                            e.target.value
                                        )
                                    }
                                />
                            </div>
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label>Reason</Label>
                        <Textarea
                            placeholder="Reason for request"
                            value={item.reason}
                            onChange={(e) =>
                                handleUpdateItem(index, "reason", e.target.value)
                            }
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Needed By</Label>
                        <Input
                            type="date"
                            min={getTodayDate()}
                            value={item.needed_at || ""}
                            onChange={(e) => {
                                const selectedDate = e.target.value;
                                if (selectedDate && !validateNeededDate(selectedDate)) {
                                    toast.error("Please select today or a future date");
                                    return;
                                }
                                handleUpdateItem(index, "needed_at", selectedDate || null);
                            }}
                        />
                        <p className="text-xs text-muted-foreground">
                            Must be today or a future date
                        </p>
                    </div>
                </CardContent>
            </Card>
        );
    };

    return (
        <div className="space-y-3">
            {editedItems.map((item, index) =>
                renderEditableItem(item, index)
            )}
            {editedItems.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                    No items. Add an item to continue.
                </p>
            )}
            
            <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={handleAddItem}
            >
                <Plus className="mr-2 h-4 w-4" />
                Add Item
            </Button>
        </div>
    );
}