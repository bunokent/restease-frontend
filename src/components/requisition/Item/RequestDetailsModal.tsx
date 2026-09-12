import { useState, useEffect, useCallback } from "react";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import {
    CalendarDays,
    ClipboardList,
    Loader2,
} from "lucide-react";

import type { Request, RequestItem } from "@/types/requisition.type";
import { cancelRequest, fetchUserRequest } from "@/services/requisition.service";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";

import RequestItemsCard from "./RequestItemsCard";
import RequestItemEditModal from "./RequestItemEditModal";

interface Props {
    requestId: string | "";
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

export default function RequestDetailsModal({
    requestId,
    open,
    onOpenChange,
    onCancelled,
}: Props) {
    const [request, setRequest] = useState<Request | null>(null);
    const [loading, setLoading] = useState(false);
    const [cancelling, setCancelling] = useState(false);


    // Which item is being edited (null = closed, "new" = add mode, RequestItem = edit mode)
    const [editingItem, setEditingItem] = useState<RequestItem | "new" | null>(null);

    // ---- Fetch request when sheet opens ----
    useEffect(() => {
        if (!requestId || !open) {
            setRequest(null);
            return;
        }

        let cancelled = false;

        async function loadRequest() {
            setLoading(true);
            try {
                const response = await fetchUserRequest(requestId as string);
                if (!cancelled) setRequest(response.data);
            } catch (error) {
                if (cancelled) return;
                const axiosError = error as AxiosError<{ message?: string }>;
                toast.error(
                    axiosError.response?.data?.message ??
                        "Failed to load request details."
                );
                onOpenChange(false);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        loadRequest();
        return () => {
            cancelled = true;
        };
    }, [requestId, open, onOpenChange]);

    const refreshRequest = useCallback(async () => {
        if (!requestId) return;
        try {
            const response = await fetchUserRequest(requestId);
            setRequest(response.data);
        } catch (error) {
            console.error("Failed to refresh request", error);
            toast.error("Failed to refresh request");
        }
    }, [requestId]);

    if (!requestId || !open) return null;

    if (loading) {
        return (
            <Sheet open={open} onOpenChange={onOpenChange}>
                <SheetContent
                    side="bottom"
                    className="mx-4 mb-4 max-h-[90vh] rounded-3xl overflow-y-auto px-6 py-4"
                >
                    <div className="flex items-center justify-center h-40">
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                </SheetContent>
            </Sheet>
        );
    }

    if (!request) return null;

    const items = request.request_items ?? [];
    const canModify = request.status === "pending";

    async function handleCancelRequest() {
        if (!request) return;
        try {
            setCancelling(true);
            const response = await cancelRequest(request.id);
            toast.success(response.message);
            await onCancelled();
            onOpenChange(false);
        } catch (error) {
            const axiosError = error as AxiosError<{ message?: string }>;
            toast.error(
                axiosError.response?.data?.message ?? "Failed to cancel request."
            );
        } finally {
            setCancelling(false);
        }
    }

    // Called by RequestItemEditSheet after a successful save
    async function handleItemSaved() {
        setEditingItem(null);
        await refreshRequest();
    }

    // Called by RequestItemsCard when user taps Remove on an item
    async function handleItemRemoved() {
        await refreshRequest();
    }

    return (
        <>
            <Sheet open={open} onOpenChange={onOpenChange}>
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
                        {/* Status + Submitted */}
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-muted-foreground">Status</p>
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

                            <div className="text-right">
                                <p className="text-sm text-muted-foreground">Submitted</p>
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
                                <h3 className="font-semibold">Requested Items</h3>
                            </div>

                            <RequestItemsCard
                                items={items}
                                canModify={canModify}
                                onEditItem={(item) => setEditingItem(item)}
                                onAddItem={() => setEditingItem("new")}
                                onItemRemoved={handleItemRemoved}
                                requestId={request.id}
                            />
                        </div>

                        {/* Cancel Request */}
                        {canModify && (
                            <>
                                <Separator />
                                <Button
                                    variant="destructive"
                                    size="lg"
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

            {/* Nested single-item edit/add sheet */}
            {editingItem !== null && (
                <RequestItemEditModal
                    requestId={request.id}
                    item={editingItem === "new" ? null : editingItem}
                    open={editingItem !== null}
                    onOpenChange={(next) => {
                        if (!next) setEditingItem(null);
                    }}
                    onSaved={handleItemSaved}
                />
            )}
        </>
    );
}