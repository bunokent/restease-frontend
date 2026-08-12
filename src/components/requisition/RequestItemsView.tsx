import { Package, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Props {
    items: any[];
}

export default function RequestItemsView({ items }: Props) {
    const renderItemView = (item: any) => {
        // Get the item name from the nested structure
        const itemName = item.item?.item?.name || "Unknown Item";
        const itemDescription = item.item?.description || "";
        const itemType = item.item?.item?.type || "";
        const itemUnit = item.item?.item?.unit || "";
        
        return (
            <Card key={item.item_detail_id || item.id}>
                <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-muted-foreground" />
                            <div>
                                {/* Primary display - Item Name */}
                                <span className="font-medium">
                                    {itemName}
                                </span>
                                {/* Secondary display - Description */}
                                {itemDescription && (
                                    <p className="text-xs text-muted-foreground">
                                        {itemDescription}
                                    </p>
                                )}
                                {/* Optional: Show type and unit as badges or small text */}
                                {(itemType || itemUnit) && (
                                    <div className="flex gap-2 mt-1">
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
                        <Badge variant="secondary">Qty {item.quantity}</Badge>
                    </div>

                    {item.reason && (
                        <div>
                            <p className="text-xs font-medium text-muted-foreground">
                                Reason
                            </p>
                            <p className="text-sm">{item.reason}</p>
                        </div>
                    )}

                    {item.needed_at && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            Needed by {item.needed_at}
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