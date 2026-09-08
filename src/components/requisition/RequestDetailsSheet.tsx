// RequestDetailsSheet.tsx - Complete updated version
import { useState, useEffect } from "react";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import {
    CalendarDays,
    ClipboardList,
    Loader2,
    Pencil,
    X,
    Check,
} from "lucide-react";

import type { Request } from "@/types/requisition.type";
import { cancelRequest, updateRequest, fetchUserRequest } from "@/services/requisition.service";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";

import RequestItemsView from "./RequestItemsView";
import RequestItemsEdit from "./RequestItemsEdit";

interface Props {
    requestId: string | "";  
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCancelled: () => Promise<void>;
    onUpdated?: (updatedRequest: Request) => Promise<void>;
}

const statusVariant = {
    pending: "bg-yellow-100 text-yellow-700",
    approved: "bg-blue-100 text-blue-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
};

export default function RequestDetailsSheet({
    requestId,
    open,
    onOpenChange,
    onCancelled,
    onUpdated,
}: Props) {
    const [request, setRequest] = useState<Request | null>(null);
    const [loading, setLoading] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [editedItems, setEditedItems] = useState<any[]>([]);

    // Fetch request when sheet opens
    useEffect(() => {
        if (!requestId || !open) {
            setRequest(null);
            return;
        }

        async function loadRequest() {
            setLoading(true);
            try {
                const response = await fetchUserRequest(requestId);
                setRequest(response.data);
            } catch (error) {
                const axiosError = error as AxiosError;
                toast.error(
                    // @ts-expect-error
                    axiosError.response?.data?.message ??
                    "Failed to load request details."
                );
                onOpenChange(false);
            } finally {
                setLoading(false);
            }
        }

        loadRequest();
    }, [requestId, open, onOpenChange]);

    // Refresh request data
    const refreshRequest = async () => {
        if (!requestId) return;
        try {
            const response = await fetchUserRequest(requestId);
            setRequest(response.data);
        } catch (error) {
            console.error("Failed to refresh request", error);
        }
    };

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

    const handleStartEdit = () => {
        setIsEditing(true);
    };

    const handleCancelEdit = () => {
        setIsEditing(false);
        setEditedItems([]);
    };

    const handleSaveUpdates = async (items: any[]) => {
        if (!request) return;

        // Validate items
        const invalidItems = items.some((item) => {
            if (item.isOtherItem) {
                return !item.item_name || !item.item_type || !item.item_unit ||
                    !item.item_detail_description || item.quantity <= 0;
            } else if (item.isOtherDetail) {
                return !item.item_id || !item.item_detail_description || item.quantity <= 0;
            } else {
                return !item.item_detail_id || item.quantity <= 0;
            }
        });

        if (invalidItems) {
            toast.error("Please fill in all required fields and ensure quantity is greater than 0");
            return;
        }

        try {
            setUpdating(true);

            const payload = {
                request_id: request.id,
                items: items.map((item) => {
                    const baseItem = {
                        request_item_id: item.id || null,
                        quantity: item.quantity,
                        reason: item.reason || null,
                        needed_at: item.needed_at || null,
                    };

                    if (item.isOtherItem) {
                        return {
                            ...baseItem,
                            item_name: item.item_name,
                            item_type: item.item_type,
                            item_unit: item.item_unit,
                            item_detail_description: item.item_detail_description,
                        };
                    } else if (item.isOtherDetail) {
                        return {
                            ...baseItem,
                            item_id: item.item_id,
                            item_detail_description: item.item_detail_description,
                        };
                    } else {
                        return {
                            ...baseItem,
                            item_detail_id: item.item_detail_id,
                        };
                    }
                }),
            };

            const response = await updateRequest(payload);
            toast.success(response.message || "Request updated successfully");

            setIsEditing(false);
            setEditedItems([]);

            // Refresh the request data
            await refreshRequest();

            if (onUpdated && response.data) {
                await onUpdated(response.data);
            }

            onOpenChange(false);
        } catch (error) {
            const axiosError = error as AxiosError;
            toast.error(
                // @ts-expect-error
                axiosError.response?.data?.message ??
                "Failed to update request."
            );
        } finally {
            setUpdating(false);
        }
    };

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="bottom"
                className="mx-4 mb-4 max-h-[90vh] rounded-3xl overflow-y-auto px-6 py-4"
            >
                <SheetHeader>
                    <div className="flex items-center justify-between">
                        <SheetTitle className="text-lg">
                            {request.request_number}
                        </SheetTitle>

                        {request.status === "pending" && !isEditing && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleStartEdit}
                            >
                                <Pencil className="mr-2 h-4 w-4" />
                                Edit
                            </Button>
                        )}

                        {isEditing && (
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleCancelEdit}
                                    disabled={updating}
                                >
                                    <X className="mr-2 h-4 w-4" />
                                    Cancel
                                </Button>
                                <Button
                                    size="sm"
                                    onClick={() => handleSaveUpdates(editedItems)}
                                    disabled={updating}
                                >
                                    {updating ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Check className="mr-2 h-4 w-4" />
                                            Save
                                        </>
                                    )}
                                </Button>
                            </div>
                        )}
                    </div>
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
                                <p className="capitalize">{request.status}</p>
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

                        {isEditing ? (
                            <RequestItemsEdit
                                items={items}
                                editedItems={editedItems}
                                setEditedItems={setEditedItems}
                            />
                        ) : (
                            <RequestItemsView
                                items={items}
                            />
                        )}
                    </div>

                    {/* Footer Actions */}
                    {request.status === "pending" && !isEditing && (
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
    );
}