import { useEffect, useMemo, useState } from "react";
import { Inbox } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import {
    fetchCashAdvanceRequests,
    fetchCashDisbursementRequests,
    fetchCashReimbursementRequests,
} from "@/services/requisition.service";
import type {
    CashAdvanceRequest,
    CashDisbursementRequest,
    CashRequest,
    CashRequestKind,
    CashReimbursementRequest,
} from "@/types/requisition.type";
import { releaseStatusLabel, releaseStatusForKind, awaitingStatusForKind } from "./constants";

import { toast } from "sonner";

import CashRequestCard from "./CashRequestCard";
import CashRequestDetailsSheet from "./CashRequestDetailsSheet";

interface Props {
    kind: CashRequestKind;
    currentUserId?: string;
}

/**
 * Legacy rows may still use the pre-workflow statuses, so fold them into the
 * status the filter pills expose (approved → awaiting release, disbursed /
 * paid / released → completed).
 */
function normalizeStatus(value: string, kind: CashRequestKind) {
    if (value === releaseStatusForKind(kind)) return "completed";
    if (value === "approved") return awaitingStatusForKind(kind);
    return value;
}

/**
 * Mobile-first list of the signed-in employee's own cash requests.
 * Filters are horizontal chips with per-status counts (matching the item and
 * job lists), results are tap-target cards, and details open in a bottom
 * sheet — all optimised for one-handed phone use.
 */
export default function CashRequestList({ kind, currentUserId }: Props) {
    const filters = useMemo(() => {
        const awaitingStatus =
            kind === "disbursement"
                ? { value: "awaiting_disbursement", label: "Awaiting Disbursement" }
                : kind === "advance"
                  ? { value: "awaiting_release", label: "Awaiting Release" }
                  : { value: "awaiting_payment", label: "Awaiting Payment" };

        return [
            { value: "all", label: "All" },
            { value: "pending", label: "Pending" },
            awaitingStatus,
            { value: "completed", label: releaseStatusLabel(kind) },
            { value: "returned", label: "Returned" },
            { value: "rejected", label: "Rejected" },
            { value: "cancelled", label: "Cancelled" },
        ];
    }, [kind]);

    const [requests, setRequests] = useState<CashRequest[]>([]);
    const [status, setStatus] = useState("all");
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<CashRequest | null>(null);

    useEffect(() => {
        // `load` is stable enough for this list; keeping it out of the
        // dependency list avoids re-fetching when the local filter changes.
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kind]);

    async function load() {
        setLoading(true);
        try {
            const params = {
                scope: "mine" as const,
            };

            const data =
                kind === "disbursement"
                    ? await fetchCashDisbursementRequests(params)
                    : kind === "advance"
                      ? await fetchCashAdvanceRequests(params)
                      : await fetchCashReimbursementRequests(params);

            setRequests(data.requests);

            // Keep the open details sheet in sync with the refreshed data so
            // the history trail shows the entry of a request that was just
            // edited.
            setSelected((current) =>
                current
                    ? (data.requests.find(
                          (request) => request.id === current.id,
                      ) ?? current)
                    : current,
            );
        } catch (error) {
            console.error(error);
            toast.error("Failed to load cash requests.");
        } finally {
            setLoading(false);
        }
    }

    // Counts per status — shown inside each filter pill.
    const statusCounts = useMemo(() => {
        return requests.reduce((acc, request) => {
            const key = normalizeStatus(request.status, kind);
            acc[key] = (acc[key] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
    }, [requests, kind]);

    const filteredRequests = useMemo(() => {
        const filtered =
            status === "all"
                ? requests
                : requests.filter(
                      (request) =>
                          normalizeStatus(request.status, kind) === status
                  );

        return [...filtered].sort(
            (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
        );
    }, [requests, status, kind]);

    return (
        <div className="space-y-3">
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {filters.map((filter) => {
                    const active = status === filter.value;
                    const count =
                        filter.value === "all"
                            ? requests.length
                            : statusCounts[filter.value] || 0;
                    return (
                        <button
                            key={filter.value}
                            type="button"
                            onClick={() => setStatus(filter.value)}
                            className={cn(
                                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
                                active
                                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                    : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                            )}
                        >
                            {filter.label}
                            {count > 0 && (
                                <span
                                    className={cn(
                                        "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]",
                                        active
                                            ? "bg-primary-foreground/20"
                                            : "bg-muted text-muted-foreground"
                                    )}
                                >
                                    {count}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {loading ? (
                <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <Skeleton
                            key={index}
                            className="h-[136px] w-full rounded-2xl"
                        />
                    ))}
                </div>
            ) : filteredRequests.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed py-14 text-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
                        <Inbox className="h-5 w-5 text-muted-foreground" />
                    </span>
                    <p className="text-sm font-medium">No requests found</p>
                    <p className="max-w-[16rem] text-xs text-muted-foreground">
                        {status === "all"
                            ? "Requests you submit will appear here."
                            : "Try a different status filter."}
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredRequests.map((request) =>
                        kind === "disbursement" ? (
                            <CashRequestCard
                                key={request.id}
                                kind="disbursement"
                                request={request as CashDisbursementRequest}
                                onView={() =>
                                    setSelected(
                                        request as CashDisbursementRequest
                                    )
                                }
                            />
                        ) : kind === "advance" ? (
                            <CashRequestCard
                                key={request.id}
                                kind="advance"
                                request={request as CashAdvanceRequest}
                                onView={() =>
                                    setSelected(
                                        request as CashAdvanceRequest
                                    )
                                }
                            />
                        ) : (
                            <CashRequestCard
                                key={request.id}
                                kind="reimbursement"
                                request={request as CashReimbursementRequest}
                                onView={() =>
                                    setSelected(
                                        request as CashReimbursementRequest
                                    )
                                }
                            />
                        )
                    )}
                </div>
            )}

            {selected && kind === "disbursement" && (
                <CashRequestDetailsSheet
                    kind="disbursement"
                    request={selected as CashDisbursementRequest}
                    currentUserId={currentUserId}
                    onChanged={load}
                    onOpenChange={(open) => !open && setSelected(null)}
                />
            )}
            {selected && kind === "advance" && (
                <CashRequestDetailsSheet
                    kind="advance"
                    request={selected as CashAdvanceRequest}
                    currentUserId={currentUserId}
                    onChanged={load}
                    onOpenChange={(open) => !open && setSelected(null)}
                />
            )}
            {selected && kind === "reimbursement" && (
                <CashRequestDetailsSheet
                    kind="reimbursement"
                    request={selected as CashReimbursementRequest}
                    currentUserId={currentUserId}
                    onChanged={load}
                    onOpenChange={(open) => !open && setSelected(null)}
                />
            )}
        </div>
    );
}
