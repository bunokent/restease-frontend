import { useState } from "react";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import {
    Pencil,
    Trash2,
    Package,
    Loader2,
    ChevronDown,
    ChevronUp,
    History,
} from "lucide-react";

import type { RequestItem, RequestItemUpdate } from "@/types/requisition.type";
import { cancelRequestItem } from "@/services/requisition.service";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Props {
    items: RequestItem[];
    canModify: boolean;
    requestId: string;
    onEditItem: (item: RequestItem) => void;
    onAddItem: () => void;
    onItemRemoved: () => Promise<void> | void;
}

const itemStatusVariant: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700",
    approved: "bg-blue-100 text-blue-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
};

export default function RequestItemsCard({
    items,
    canModify,
    requestId,
    onEditItem,
    onAddItem,
    onItemRemoved,
}: Props) {
    const [pendingRemoveId, setPendingRemoveId] = useState<number | null>(null);
    const [removing, setRemoving] = useState(false);
    const [expandedHistory, setExpandedHistory] = useState<Record<number, boolean>>({});

    const itemToRemove = items.find((i) => i.id === pendingRemoveId) ?? null;

    async function confirmRemove() {
        if (!itemToRemove) return;
        try {
            setRemoving(true);
            await cancelRequestItem(requestId, itemToRemove.id);
            toast.success("Item removed from request");
            setPendingRemoveId(null);
            await onItemRemoved();
        } catch (error) {
            const axiosError = error as AxiosError<{ message?: string }>;
            toast.error(
                axiosError.response?.data?.message ?? "Failed to remove item."
            );
        } finally {
            setRemoving(false);
        }
    }

    function toggleHistory(id: number) {
        setExpandedHistory((prev) => ({ ...prev, [id]: !prev[id] }));
    }

    if (items.length === 0) {
        return (
            <div className="space-y-3">
                <p className="text-sm text-muted-foreground text-center py-4">
                    No items in this request.
                </p>
                {canModify && (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={onAddItem}
                    >
                        + Add Item
                    </Button>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {items.map((item) => {
                const detail = item.item_detail;
                const itemName = detail?.item?.name ?? "Unknown item";
                const detailDesc = detail?.description ?? "";

                const isCancelled = item.status === "cancelled";
                const canEditThis = canModify && item.status === "pending";
                const updates = item.updates ?? [];
                const historyOpen = !!expandedHistory[item.id];

                return (
                    <Card
                        key={item.id}
                        className={isCancelled ? "opacity-60" : ""}
                    >
                        <CardContent className="p-4 space-y-2">
                            {/* Header: name + status */}
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <Package className="h-4 w-4 text-muted-foreground shrink-0" />
                                        <p className="font-medium truncate">{itemName}</p>
                                    </div>
                                    {detailDesc && (
                                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                            {detailDesc}
                                        </p>
                                    )}
                                </div>

                                <Badge
                                    className={`shrink-0 ${
                                        itemStatusVariant[item.status] ?? ""
                                    }`}
                                >
                                    <span className="capitalize">{item.status}</span>
                                </Badge>
                            </div>

                            {/* Quantity + date */}
                            <div className="flex items-center justify-between text-sm pt-1">
                                <span className="text-muted-foreground">
                                    Qty:{" "}
                                    <span className="text-foreground font-medium">
                                        {Number(item.quantity)}
                                    </span>
                                </span>
                                <span className="text-muted-foreground">
                                    Needed by:{" "}
                                    <span className="text-foreground">
                                        {item.needed_at
                                            ? new Date(item.needed_at).toLocaleDateString(
                                                  "en-US",
                                                  {
                                                      month: "short",
                                                      day: "numeric",
                                                      year: "numeric",
                                                  }
                                              )
                                            : "-"}
                                    </span>
                                </span>
                            </div>

                            {item.reason && (
                                <p className="text-xs text-muted-foreground italic">
                                    "{item.reason}"
                                </p>
                            )}

                            {/* Actions */}
                            {canEditThis && (
                                <div className="flex gap-2 pt-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="flex-1"
                                        onClick={() => onEditItem(item)}
                                    >
                                        <Pencil className="mr-2 h-4 w-4" />
                                        Edit
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="flex-1 text-destructive hover:text-destructive"
                                        onClick={() => setPendingRemoveId(item.id)}
                                    >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Remove
                                    </Button>
                                </div>
                            )}

                            {/* History toggle */}
                            {updates.length > 0 && (
                                <>
                                    <Separator className="my-1" />
                                    <button
                                        type="button"
                                        onClick={() => toggleHistory(item.id)}
                                        className="w-full flex items-center justify-between text-xs text-muted-foreground py-1"
                                    >
                                        <span className="flex items-center gap-1.5">
                                            <History className="h-3.5 w-3.5" />
                                            History ({updates.length})
                                        </span>
                                        {historyOpen ? (
                                            <ChevronUp className="h-3.5 w-3.5" />
                                        ) : (
                                            <ChevronDown className="h-3.5 w-3.5" />
                                        )}
                                    </button>

                                    {historyOpen && (
                                        <div className="space-y-2 pt-1">
                                            {/* Current state (synthesized from RequestItem) */}
                                            <HistoryRow
                                                update={{
                                                    request_item_id: item.id,
                                                    edited_by: "",
                                                    item_detail_id: item.item_detail_id,
                                                    item_detail_description: detailDesc || null,
                                                    quantity: item.quantity,
                                                    status: item.status,
                                                    reason: item.reason ?? null,
                                                    needed_at: item.needed_at ?? null,
                                                    created_at: new Date().toISOString(),
                                                }}
                                                label="Current"
                                                isLatest
                                            />

                                            {/* Past snapshots — newest first (already ordered by backend) */}
                                            {updates.map((u, idx) => (
                                                <HistoryRow
                                                    key={`${item.id}-${idx}`}
                                                    update={u}
                                                    label={
                                                        idx === updates.length - 1
                                                            ? "Created"
                                                            : "Previous"
                                                    }
                                                />
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}
                        </CardContent>
                    </Card>
                );
            })}

            {canModify && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={onAddItem}
                >
                    + Add Item
                </Button>
            )}

            {/* Remove confirm dialog */}
            <AlertDialog
                open={pendingRemoveId !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingRemoveId(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remove this item?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will mark the item as removed from the request.
                            You can't undo this action.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={removing}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmRemove();
                            }}
                            disabled={removing}
                            className="bg-destructive hover:bg-destructive/90"
                        >
                            {removing && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            {removing ? "Removing..." : "Remove"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

// ---------- Sub-component for one history entry ----------
interface HistoryRowProps {
    update: RequestItemUpdate;
    label?: string;      // "Current" | "Previous" | "Created"
    isLatest?: boolean;  // highlight styling
}

function HistoryRow({ update, label, isLatest }: HistoryRowProps) {
    const detailText =
        update.item_detail_description ??
        (update.item_detail_id
            ? `Detail ${update.item_detail_id.slice(0, 8)}…`
            : null);

    const statusVariant = itemStatusVariant[update.status] ?? "";

    return (
        <div
            className={`rounded-md border p-2.5 text-xs space-y-1 ${
                isLatest
                    ? "bg-primary/5 border-primary/30"
                    : "bg-muted/30"
            }`}
        >
            <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">
                    {update.created_at ? formatDate(update.created_at) : "Now"}
                </span>
                {label && (
                    <span className="text-[10px] uppercase tracking-wide text-primary font-medium">
                        {label}
                    </span>
                )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
                <Badge className={`${statusVariant} text-[10px] py-0 h-5`}>
                    <span className="capitalize">{update.status}</span>
                </Badge>
                <span className="text-muted-foreground">
                    Qty:{" "}
                    <span className="text-foreground font-medium">
                        {Number(update.quantity)}
                    </span>
                </span>
                {update.needed_at && (
                    <span className="text-muted-foreground">
                        Needed: {String(update.needed_at).split(" ")[0]}
                    </span>
                )}
            </div>

            {detailText && (
                <p className="text-muted-foreground line-clamp-2">{detailText}</p>
            )}

            {update.reason && (
                <p className="text-muted-foreground italic">"{update.reason}"</p>
            )}
        </div>
    );
}

// ---------- Helpers ----------
function formatDate(value: string | null | undefined): string {
    if (!value) return "—";
    // value like "2026-09-12" or "2026-09-12 14:23:00"
    const d = new Date(value.replace(" ", "T"));
    if (isNaN(d.getTime())) return value;
    return d.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: d.getHours() || d.getMinutes() ? "2-digit" : undefined,
        minute: d.getHours() || d.getMinutes() ? "2-digit" : undefined,
    });
}