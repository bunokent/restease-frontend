import { Package, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Props {
    items: any[];
}

export default function RequestItemsView({ items }: Props) {
    const renderItemView = (item: any) => {
        let displayName = "Unknown Item";
        
        if (item.item?.description) {
            displayName = item.item.description;
        }

        return (
            <Card key={item.item_detail_id || item.id}>
                <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">
                                {displayName}
                            </span>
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