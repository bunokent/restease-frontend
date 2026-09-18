import {
    CalendarDays,
    Package,
    ChevronRight,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

import type { Request } from "@/types/requisition.type";

interface Props {
    request: Request;
    onClick?: () => void;
}

const statusVariant = {
    pending:
        "bg-yellow-500/10 text-yellow-600 dark:text-yellow-500 border-yellow-500/20",
    approved:
        "bg-blue-500/10 text-blue-600 dark:text-blue-500 border-blue-500/20",
    completed:
        "bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20",
    cancelled:
        "bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20",
};

export default function RequestCard({ request, onClick }: Props) {
    const items = request.request_items ?? [];
    const visibleItems = items.slice(0, 2);
    const remaining = items.length - visibleItems.length;

    return (
        <Card
            onClick={onClick}
            className="cursor-pointer transition-colors hover:bg-muted/40 active:scale-[0.99]"
        >
            <CardContent className="p-3">
                {/* Header row: number + status + chevron */}
                <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-sm font-semibold">
                        {request.request_number}
                    </h3>

                    <div className="flex shrink-0 items-center gap-1">
                        <Badge
                            variant="outline"
                            className={`px-1.5 py-0 text-[10px] capitalize ${
                                statusVariant[
                                    request.status as keyof typeof statusVariant
                                ] ?? ""
                            }`}
                        >
                            {request.status}
                        </Badge>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                </div>

                {/* Date — compact, same line height as items */}
                <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5" />
                    <span className="text-foreground">
                        {request.created_at
                            ? new Date(request.created_at).toLocaleDateString(
                                    "en-US",
                                    {
                                        month: "short",
                                        day: "numeric",
                                        year: "numeric",
                                    }
                                )
                            : "-"}
                    </span>
                </div>

                {/* Items preview */}
                <div className="mt-2 flex items-start gap-2">
                    <Package className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />

                    <div className="min-w-0 flex-1 space-y-0.5">
                        {visibleItems.length === 0 && (
                            <p className="text-xs text-muted-foreground">
                                No items
                            </p>
                        )}

                        {visibleItems.map((item, i) => {
                            const itemName =
                                item.item_detail?.item?.name ?? "Unknown Item";
                            const itemDescription =
                                item.item_detail?.description ?? "";

                            return (
                                <div
                                    key={item.item_detail_id ?? i}
                                    className="min-w-0"
                                >
                                    <p className="truncate text-xs">
                                        <span className="text-muted-foreground">
                                            •
                                        </span>{" "}
                                        {itemName}{" "}
                                        <span className="text-muted-foreground">
                                            × {item.quantity}
                                        </span>
                                    </p>
                                    {itemDescription && (
                                        <p className="truncate pl-3 text-[11px] text-muted-foreground">
                                            {itemDescription}
                                        </p>
                                    )}
                                </div>
                            );
                        })}

                        {remaining > 0 && (
                            <p className="text-[11px] font-medium text-muted-foreground">
                                +{remaining} more item
                                {remaining === 1 ? "" : "s"}
                            </p>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}