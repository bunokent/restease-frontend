import {
    CalendarDays,
    Package,
    // ChevronRight,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

import type { Request } from "@/types/requisition.type";

interface Props {
    request: Request;
    onClick?: () => void;
}

const statusVariant = {
    pending: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-500 border-yellow-500/20",
    approved: "bg-blue-500/10 text-blue-600 dark:text-blue-500 border-blue-500/20",
    completed: "bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20",
    cancelled: "bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20",
};

export default function RequestCard({
    request,
    onClick,
}: Props) {
    const items = request.request_items ?? [];

    console.log(request)

    return (
        <Card
            onClick={onClick}
            className="cursor-pointer transition-colors hover:bg-muted/40 active:scale-[0.99]"
        >
            <CardContent className="space-y-4 p-4">

                {/* Header */}
                <div className="flex items-start justify-between">
                    <div>
                        <h3 className="font-semibold">
                            {request.request_number}
                        </h3>
                    </div>

                    <Badge
                        className={
                            statusVariant[
                                request.status as keyof typeof statusVariant
                            ]
                            
                        }
                    >
                        <p className="capitalize">{request.status}</p>
                    </Badge>
                </div>

                {/* Date */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CalendarDays className="h-4 w-4" />

                    <span>{request.created_at}</span>
                </div>

                {/* Items */}
                <div className="flex items-start gap-2">
                    <Package className="mt-0.5 h-4 w-4 text-muted-foreground" />

                    <div className="flex-1 space-y-1">
                        {items.slice(0, 2).map((item) => {
                            const itemName = item.item_detail?.item?.name || "Unknown Item";
                            const itemDescription = item.item_detail?.description || "";
                            
                            return (
                                <div key={item.item_detail_id} className="text-sm">
                                    <p>
                                        • {itemName} × {item.quantity}
                                    </p>
                                    {itemDescription && (
                                        <p className="text-xs text-muted-foreground ml-4">
                                            {itemDescription}
                                        </p>
                                    )}
                                </div>
                            );
                        })}
                        {items.length > 2 && (
                            <p className="text-xs text-muted-foreground">
                                +{items.length - 2} more item
                                {items.length > 3 ? "s" : ""}
                            </p>
                        )}
                    </div>

                    {/* <ChevronRight className="h-5 w-5 text-muted-foreground" /> */}
                </div>
            </CardContent>
        </Card>
    );
}