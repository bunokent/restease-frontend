import {
    CalendarDays,
    Package,
    ClipboardList,
    Clock,
    Loader2,
} from "lucide-react";

import type { Request } from "@/types/requisition.type";

import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";

import { useState } from "react";
import type { AxiosError } from "axios";
import { toast } from "sonner";

import { cancelRequest } from "@/services/requisition.service";

interface Props {
    request: Request | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCancelled: () => Promise<void>;
}

const statusVariant = {
    pending: "bg-yellow-100 text-yellow-700",
    approved: "bg-blue-100 text-blue-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
};

export default function RequestDetailsSheet({
    request,
    open,
    onOpenChange,
    onCancelled,
}: Props) {
    if (!request) return null;

    const items = request.request_items ?? [];

    const [cancelling, setCancelling] = useState(false);

    async function handleCancelRequest() {
        if (!request) return;

        try {
            setCancelling(true);

            const response = await cancelRequest(request.id);

            toast.success(response.message);

            await onCancelled();

            onOpenChange(false);
        } catch (error) {
            const axiosError = error as AxiosError;

            toast.error(
                // @ts-expect-error
                axiosError.response?.data?.message ??
                    "Failed to cancel request."
            );
        } finally {
            setCancelling(false);
        }
    }

    return (
        <div>
            <Sheet
                open={open}
                onOpenChange={onOpenChange}
            >
                <SheetContent
                    side="bottom"
                    className="mx-4 mb-4 max-h-[90vh] rounded-3xl overflow-y-auto px-6 py-4"
                >
                    <SheetHeader>
                        <SheetTitle className="text-lg">
                            {request.request_number}
                        </SheetTitle>
                    </SheetHeader>

                    <div className="mt-6 space-y-6">
                        {/* Status */}
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Status
                                </p>

                                <Badge
                                    className={
                                        statusVariant[
                                            request.status as keyof typeof statusVariant
                                        ]
                                    }
                                >
                                    {request.status}
                                </Badge>
                            </div>

                            <div className="text-right">
                                <p className="text-sm text-muted-foreground">
                                    Submitted
                                </p>

                                <div className="mt-1 flex items-center justify-end gap-1 text-sm">
                                    <CalendarDays className="h-4 w-4" />
                                    {request.created_at}
                                </div>
                            </div>
                        </div>

                        <Separator />

                        {/* Items */}
                        <div className="space-y-3">
                            <div className="flex items-center gap-2">
                                <ClipboardList className="h-5 w-5" />

                                <h3 className="font-semibold">
                                    Requested Items
                                </h3>
                            </div>

                            {items.map((item) => (
                                <Card key={item.item_id}>
                                    <CardContent className="space-y-3 p-4">
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-2">
                                                <Package className="h-4 w-4 text-muted-foreground" />

                                                <span className="font-medium">
                                                    {item.item?.name}
                                                </span>
                                            </div>

                                            <Badge variant="secondary">
                                                Qty {item.quantity}
                                            </Badge>
                                        </div>

                                        {item.reason && (
                                            <div>
                                                <p className="text-xs font-medium text-muted-foreground">
                                                    Reason
                                                </p>

                                                <p className="text-sm">
                                                    {item.reason}
                                                </p>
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
                            ))}
                        </div>

                        {/* Footer */}
                        {request.status === "pending" && (
                            <>
                                <Separator />

                               <Button
                                    variant="destructive"
                                    className="w-full"
                                    onClick={handleCancelRequest}
                                    disabled={cancelling}
                                >
                                    {cancelling && (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    )}

                                    {cancelling ? "Cancelling..." : "Cancel Request"}
                                </Button>
                            </>
                        )}
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
}