import { useState } from "react";
import { Package, Clock, ChevronDown, ChevronRight, History } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Props {
    items: any[];
}

export default function RequestItemsView({ items }: Props) {
    // Track which items have their history expanded
    const [expandedHistory, setExpandedHistory] = useState<Record<string | number, boolean>>({});

    // Helper function to format date as YYYY-MM-DD
    const formatDateOnly = (date: string | null | undefined): string => {
        if (!date) return "";
        // Extract just the date part (YYYY-MM-DD)
        return date.split(' ')[0];
    };

    // Helper function to format datetime - keep it simple
    const formatDateTime = (date: string | null | undefined): string => {
        if (!date) return "";
        return date; // Return as-is from database
    };

    // Toggle history expansion
    const toggleHistory = (itemId: string | number) => {
        setExpandedHistory(prev => ({
            ...prev,
            [itemId]: !prev[itemId]
        }));
    };

    // Check if two updates are different
    const areUpdatesDifferent = (update1: any, update2: any) => {
        return (
            Number(update1.quantity) !== Number(update2.quantity) ||
            update1.reason !== update2.reason ||
            update1.needed_at !== update2.needed_at ||
            update1.item_detail_id !== update2.item_detail_id
        );
    };

    const renderItemView = (item: any) => {
        const itemId = item.id || item.item_detail_id || Math.random();
        const isHistoryExpanded = expandedHistory[itemId] || false;
        
        // Get the item name from the nested structure
        const itemName = item.item?.item?.name || "Unknown Item";
        const itemDescription = item.item?.description || "";
        const itemType = item.item?.item?.type || "";
        const itemUnit = item.item?.item?.unit || "";
        
        // CURRENT DATA is on the item itself
        const currentData = {
            quantity: item.quantity,
            reason: item.reason,
            needed_at: item.needed_at,
            status: item.status,
        };
        
        // Format the needed_at date
        const formattedNeededAt = formatDateOnly(currentData.needed_at);
        
        // Check if this item has updates
        const hasUpdates = item.updates && item.updates.length > 0;
        
        // ✅ Sort updates by created_at (OLDEST FIRST for chronological display)
        const sortedUpdates = hasUpdates ? [...item.updates].sort((a, b) => {
            return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        }) : [];

        // ✅ Filter out duplicate updates and skip the first one (initial creation)
        const getFilteredUpdates = () => {
            const filteredUpdates = [];
            let lastUpdate = null;
            
            // Skip the first update (index 0) - it's the initial creation
            // Start from index 1
            for (let i = 1; i < sortedUpdates.length; i++) {
                const update = sortedUpdates[i];
                // Skip if this update is the same as the last one we kept
                const isDifferent = !lastUpdate || areUpdatesDifferent(update, lastUpdate);
                
                if (isDifferent) {
                    filteredUpdates.push(update);
                    lastUpdate = update;
                }
            }
            
            return filteredUpdates;
        };

        const filteredUpdates = getFilteredUpdates();

        console.log(items)

        // ✅ Only show history if there are changes after the initial creation
        const hasHistory = filteredUpdates.length > 0;

        // Check if the item has been removed (status is 'cancelled')
        if (currentData.status === 'cancelled') {
            return (
                <Card key={itemId} className="border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30">
                    <CardContent className="space-y-3 p-4">
                        <div className="flex items-start gap-2">
                            <div className="flex items-start gap-2 flex-1 min-w-0">
                                <Package className="h-4 w-4 text-red-500 dark:text-red-400 shrink-0 mt-0.5" />
                                <div className="min-w-0 flex-1">
                                    <span className="font-medium text-red-700 dark:text-red-300 line-through block truncate">
                                        {itemName}
                                    </span>
                                    {itemDescription && (
                                        <p className="text-xs text-red-500 dark:text-red-400 line-through truncate">
                                            {itemDescription}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <Badge variant="destructive" className="shrink-0">
                                Removed
                            </Badge>
                        </div>
                        
                        <div>
                            <p className="text-xs font-medium text-muted-foreground">
                                Removal Reason
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {currentData.reason || 'Item was removed from the request'}
                            </p>
                        </div>

                        {formattedNeededAt && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Clock className="h-4 w-4 shrink-0" />
                                <span>Originally needed by {formattedNeededAt}</span>
                            </div>
                        )}
                        
                        {/* Show update history for removed items */}
                        {hasHistory && (
                            <div className="mt-2 pt-2 border-t border-red-200 dark:border-red-800">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-full justify-between px-2 h-auto py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                                    onClick={() => toggleHistory(itemId)}
                                >
                                    <span className="flex items-center gap-1">
                                        <History className="h-3 w-3" />
                                        Update History ({filteredUpdates.length} changes)
                                    </span>
                                    {isHistoryExpanded ? (
                                        <ChevronDown className="h-4 w-4" />
                                    ) : (
                                        <ChevronRight className="h-4 w-4" />
                                    )}
                                </Button>
                                
                                {isHistoryExpanded && (
                                    <div className="mt-2 space-y-2">
                                        {filteredUpdates.map((update: any, index: number) => {
                                            const isLatest = index === filteredUpdates.length - 1;
                                            
                                            return (
                                                <div 
                                                    key={index} 
                                                    className={`text-xs p-2 rounded-lg ${
                                                        isLatest && update.status !== 'cancelled'
                                                            ? 'bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-800' 
                                                            : 'bg-gray-50 dark:bg-gray-800/50'
                                                    }`}
                                                >
                                                    <div className="flex flex-col gap-1">
                                                        <div className="flex justify-between items-start">
                                                            <div className="flex-1 min-w-0">
                                                                {isLatest && update.status !== 'cancelled' && (
                                                                    <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 block">
                                                                        Latest Version
                                                                    </span>
                                                                )}
                                                                {update.status === 'cancelled' && (
                                                                    <span className="text-[10px] font-semibold text-red-600 dark:text-red-400 block">
                                                                        Removed
                                                                    </span>
                                                                )}
                                                                <p className="font-medium text-foreground truncate">
                                                                    {itemName}
                                                                </p>
                                                                {/* ✅ ADDED: Display item_detail_description */}
                                                                {update.item_detail_description && (
                                                                    <p className="text-muted-foreground text-[10px] truncate">
                                                                        Item: {update.item_detail_description}
                                                                    </p>
                                                                )}
                                                                <p className="text-muted-foreground">
                                                                    Qty: {update.quantity || 'N/A'}
                                                                </p>
                                                            </div>
                                                            <span className="text-[10px] text-muted-foreground whitespace-nowrap ml-2">
                                                                {formatDateTime(update.created_at)}
                                                            </span>
                                                        </div>
                                                        
                                                        {update.reason && (
                                                            <div>
                                                                <p className="text-[10px] font-medium text-muted-foreground">
                                                                    {update.status === 'cancelled' ? 'Removal Reason' : 'Reason'}
                                                                </p>
                                                                <p className="text-xs wrap-break-words">
                                                                    {update.reason}
                                                                </p>
                                                            </div>
                                                        )}
                                                        
                                                        {update.status === 'cancelled' && (
                                                            <Badge variant="destructive" className="text-[10px]">
                                                                Removed
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            );
        }

        // Check if this item has been updated
        const hasBeenUpdated = hasHistory;

        return (
            <Card key={itemId} className={hasBeenUpdated ? "border-blue-200 dark:border-blue-800" : ""}>
                <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                            <Package className="h-4 w-4 text-muted-foreground shrink-0" />
                            <div className="min-w-0 flex-1">
                                <span className="font-medium block truncate">
                                    {itemName}
                                </span>
                                {itemDescription && (
                                    <p className="text-xs text-muted-foreground truncate">
                                        {itemDescription}
                                    </p>
                                )}
                                {(itemType || itemUnit) && (
                                    <div className="flex flex-wrap gap-1 mt-1">
                                        {itemType && (
                                            <span className="text-xs bg-muted px-2 py-0.5 rounded">
                                                {itemType}
                                            </span>
                                        )}
                                        {itemUnit && (
                                            <span className="text-xs bg-muted px-2 py-0.5 rounded">
                                                {itemUnit}
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0 ml-2">
                            <Badge variant="secondary" className="whitespace-nowrap">
                                Qty {currentData.quantity}
                            </Badge>
                            {hasBeenUpdated && (
                                <Badge variant="outline" className="text-xs text-blue-500">
                                    Updated
                                </Badge>
                            )}
                        </div>
                    </div>

                    {currentData.reason && (
                        <div>
                            <p className="text-xs font-medium text-muted-foreground">
                                Reason
                            </p>
                            <p className="text-sm wrap-break-words">{currentData.reason}</p>
                        </div>
                    )}

                    {formattedNeededAt && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4 shrink-0" />
                            <span>Needed by {formattedNeededAt}</span>
                        </div>
                    )}

                    {/* Update History - Collapsible */}
                    {hasHistory && (
                        <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                            <Button
                                variant="ghost"
                                size="sm"
                                className="w-full justify-between px-2 h-auto py-1 text-xs font-medium text-muted-foreground hover:text-foreground dark:hover:text-foreground"
                                onClick={() => toggleHistory(itemId)}
                            >
                                <span className="flex items-center gap-1">
                                    <History className="h-3 w-3" />
                                    Update History ({filteredUpdates.length} changes)
                                </span>
                                {isHistoryExpanded ? (
                                    <ChevronDown className="h-4 w-4" />
                                ) : (
                                    <ChevronRight className="h-4 w-4" />
                                )}
                            </Button>
                            
                            {isHistoryExpanded && (
                                <div className="mt-2 space-y-2">
                                    {filteredUpdates.map((update: any, index: number) => {
                                        const isLatest = index === filteredUpdates.length - 1;
                                        
                                        return (
                                            <div 
                                                key={index} 
                                                className={`text-xs p-2 rounded-lg ${
                                                    isLatest && !hasBeenUpdated
                                                        ? 'bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-800' 
                                                        : 'bg-gray-50 dark:bg-gray-800/50'
                                                }`}
                                            >
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex justify-between items-start">
                                                        <div className="flex-1 min-w-0">
                                                            {isLatest && (
                                                                <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 block">
                                                                    {hasBeenUpdated ? 'Previous Version' : 'Current Version'}
                                                                </span>
                                                            )}
                                                            <p className="font-medium text-foreground truncate">
                                                                {itemName}
                                                            </p>
                                                            {/* ✅ ADDED: Display item_detail_description */}
                                                            {update.item_detail_description && (
                                                                <p className="text-muted-foreground text-[10px] truncate">
                                                                    Item: {update.item_detail_description}
                                                                </p>
                                                            )}
                                                            <p className="text-muted-foreground">
                                                                Qty: {update.quantity || 'N/A'}
                                                            </p>
                                                        </div>
                                                        <span className="text-[10px] text-muted-foreground whitespace-nowrap ml-2">
                                                            {formatDateTime(update.created_at)}
                                                        </span>
                                                    </div>
                                                    
                                                    {update.reason && (
                                                        <div>
                                                            <p className="text-[10px] font-medium text-muted-foreground">
                                                                Reason
                                                            </p>
                                                            <p className="text-xs wrap-break-words">
                                                                {update.reason}
                                                            </p>
                                                        </div>
                                                    )}
                                                    
                                                    {update.needed_at && (
                                                        <div className="flex items-center gap-1 text-muted-foreground">
                                                            <Clock className="h-3 w-3" />
                                                            <span className="text-[10px]">
                                                                Needed by: {formatDateOnly(update.needed_at)}
                                                            </span>
                                                        </div>
                                                    )}
                                                    
                                                    {update.status === 'cancelled' && (
                                                        <Badge variant="destructive" className="text-[10px]">
                                                            Removed
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                    
                                    {item.updates && item.updates.length > (filteredUpdates.length + 1) && (
                                        <p className="text-[10px] text-muted-foreground text-center">
                                            + {item.updates.length - filteredUpdates.length - 1} duplicate/unchanged updates
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>
        );
    };

    return (
        <div className="space-y-3">
            {items.map((item) => renderItemView(item))}
            {items.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                    No items requested
                </p>
            )}
        </div>
    );
}