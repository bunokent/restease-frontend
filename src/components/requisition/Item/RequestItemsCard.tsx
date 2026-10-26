import { useState } from "react";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import {
    Pencil,
    Trash2,
    Package,
    Hammer,
    Loader2,
    ChevronDown,
    ChevronUp,
    History,
    ImageOff,
    Image as ImageIcon,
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
    const [expandedImage, setExpandedImage] = useState<Record<number, boolean>>({});
    const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});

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

    function toggleImage(id: number) {
        setExpandedImage((prev) => ({ ...prev, [id]: !prev[id] }));
    }

    function markImageBroken(id: number) {
        setBrokenImages((prev) => ({ ...prev, [id]: true }));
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
        <div className="space-y-2">
            {items.map((item) => {
                const detail = item.item_detail;
                const itemName = detail?.item?.name ?? "Unknown item";
                const detailDesc = detail?.description ?? "";

                const isCancelled = item.status === "cancelled";
                const canEditThis = canModify && item.status === "pending";
                const updates = item.request_item_updates ?? [];
                const historyOpen = !!expandedHistory[item.id];

                // `image_path` is the source of truth; `image_url` can be a
                // non-null storage URL even when no image was uploaded.
                const imageSrc = item.image_path
                    ? item.image_url ?? null
                    : null;
                const imageOpen = !!expandedImage[item.id];
                const imageBroken = brokenImages[item.id];

                return (
                    <Card
                        key={item.id}
                        className={`rounded-lg border shadow-none ${
                            isCancelled ? "opacity-60" : ""
                        }`}
                    >
                        <CardContent className="p-3 space-y-1.5">
                            {/* Header: icon + name + status */}
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                        <p className="text-sm font-medium truncate">
                                            {itemName}
                                        </p>
                                    </div>
                                    {detailDesc && (
                                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                                            {detailDesc}
                                        </p>
                                    )}
                                </div>

                                <Badge
                                    className={`shrink-0 text-[10px] py-0 h-5 ${
                                        itemStatusVariant[item.status] ?? ""
                                    }`}
                                >
                                    <span className="capitalize">{item.status}</span>
                                </Badge>
                            </div>

                            {/* Meta row: qty + date + photo toggle */}
                            <div className="flex items-center justify-between text-xs pt-0.5 gap-2">
                                <span className="text-muted-foreground">
                                    Qty:{" "}
                                    <span className="text-foreground font-medium">
                                        {Number(item.quantity)}
                                    </span>
                                </span>
                                <span className="text-muted-foreground truncate">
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

                                {imageSrc && (
                                    <button
                                        type="button"
                                        onClick={() => toggleImage(item.id)}
                                        className="flex items-center gap-1 text-muted-foreground hover:text-foreground shrink-0"
                                    >
                                        <ImageIcon className="h-3.5 w-3.5" />
                                        {imageOpen ? "Hide" : "Photo"}
                                    </button>
                                )}
                            </div>

                            {item.job_order && (
                                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-md bg-muted/40 px-2 py-1 text-[11px]">
                                    <Hammer className="h-3 w-3 shrink-0 text-muted-foreground" />
                                    <span className="text-muted-foreground">
                                        Job Order:
                                    </span>
                                    <span className="font-medium">
                                        {item.job_order.serial_num ??
                                            `#${item.job_order.id}`}
                                    </span>
                                    {item.job_order.casket_name && (
                                        <span className="truncate text-muted-foreground">
                                            · {item.job_order.casket_name}
                                        </span>
                                    )}
                                </div>
                            )}

                            {item.reason && (
                                <p className="text-[11px] text-muted-foreground italic leading-snug">
                                    "{item.reason}"
                                </p>
                            )}

                            {/* Image — hidden by default, compact when shown */}
                            {imageOpen && imageSrc && (
                                <div className="rounded-md border overflow-hidden bg-muted mt-1">
                                    {imageBroken ? (
                                        <div className="h-24 flex flex-col items-center justify-center text-muted-foreground gap-1">
                                            <ImageOff className="h-4 w-4" />
                                            <span className="text-[10px]">
                                                Image unavailable
                                            </span>
                                        </div>
                                    ) : (
                                        <img
                                            src={imageSrc}
                                            alt={itemName}
                                            loading="lazy"
                                            decoding="async"
                                            className="w-full h-40 object-cover"
                                            onError={() => markImageBroken(item.id)}
                                        />
                                    )}
                                </div>
                            )}

                            {/* Actions */}
                            {canEditThis && (
                                <div className="flex gap-2 pt-1">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="flex-1 h-8 text-xs"
                                        onClick={() => onEditItem(item)}
                                    >
                                        <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                        Edit
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="flex-1 h-8 text-xs text-destructive hover:text-destructive"
                                        onClick={() => setPendingRemoveId(item.id)}
                                    >
                                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                        Remove
                                    </Button>
                                </div>
                            )}

                            {/* History toggle */}
                            {updates.length > 0 && (
                                <>
                                    <Separator className="my-0.5" />
                                    <button
                                        type="button"
                                        onClick={() => toggleHistory(item.id)}
                                        className="w-full flex items-center justify-between text-[11px] text-muted-foreground py-0.5"
                                    >
                                        <span className="flex items-center gap-1">
                                            <History className="h-3 w-3" />
                                            History ({updates.length})
                                        </span>
                                        {historyOpen ? (
                                            <ChevronUp className="h-3 w-3" />
                                        ) : (
                                            <ChevronDown className="h-3 w-3" />
                                        )}
                                    </button>

                                    {historyOpen && (
                                        <div className="space-y-1.5 pt-0.5">
                                            <HistoryRow
                                                update={{
                                                    request_item_id: item.id,
                                                    edited_by: "",
                                                    item_detail_id: item.item_detail_id,
                                                    item_detail: detail,
                                                    item_detail_description:
                                                        detailDesc || null,
                                                    quantity: item.quantity,
                                                    status: item.status,
                                                    reason: item.reason ?? null,
                                                    needed_at: item.needed_at ?? "",
                                                    created_at:
                                                        new Date().toISOString(),
                                                }}
                                                label="Current"
                                                isLatest
                                            />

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
                    className="w-full h-8 text-xs"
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
    label?: string;
    isLatest?: boolean;
}

function HistoryRow({ update, label, isLatest }: HistoryRowProps) {
    const detailText =
        update.item_detail?.description ??
        (update.item_detail_id
            ? `Detail ${update.item_detail_id.slice(0, 8)}…`
            : null);

    const statusVariant = itemStatusVariant[update.status] ?? "";

    return (
        <div
            className={`rounded-md border p-2 text-[11px] space-y-0.5 ${
                isLatest ? "bg-primary/5 border-primary/30" : "bg-muted/30"
            }`}
        >
            <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">
                    {update.created_at ? formatDate(update.created_at) : "Now"}
                </span>
                {label && (
                    <span className="text-[9px] uppercase tracking-wide text-primary font-medium">
                        {label}
                    </span>
                )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
                <Badge
                    className={`${statusVariant} text-[9px] py-0 h-4 px-1.5`}
                >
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
                        {update.needed_at
                            ? new Date(update.needed_at).toLocaleDateString(
                                  "en-US",
                                  {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                  }
                              )
                            : "-"}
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