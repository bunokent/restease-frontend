import { useEffect, useMemo, useState } from "react";
import { Inbox, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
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
import { releaseStatusLabel } from "./constants";

import { toast } from "sonner";

import CashRequestCard from "./CashRequestCard";
import CashRequestDetailsSheet from "./CashRequestDetailsSheet";

interface Props {
    kind: CashRequestKind;
    currentUserId?: string;
}

/**
 * Mobile-first list of the signed-in employee's own cash requests.
 * Filters are horizontal chips, results are tap-target cards, and details
 * open in a bottom sheet — all optimised for one-handed phone use.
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
            { value: "form_generated", label: "Form Generated" },
            { value: "awaiting_signed_form", label: "Awaiting Signed Form" },
            { value: "completed", label: releaseStatusLabel(kind) },
            { value: "returned", label: "Returned" },
            { value: "rejected", label: "Rejected" },
            { value: "cancelled", label: "Cancelled" },
        ];
    }, [kind]);

    const [requests, setRequests] = useState<CashRequest[]>([]);
    const [status, setStatus] = useState("all");
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<CashRequest | null>(null);

    useEffect(() => {
        // `load` reads the latest filters; keeping it out of the dependency
        // list avoids re-creating (and re-firing) it on every render.
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kind, status, search]);

    async function load() {
        setLoading(true);
        try {
            const params = {
                scope: "mine" as const,
                status,
                search: search || undefined,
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

    return (
        <div className="space-y-3">
            <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    className="h-11 rounded-xl pl-10"
                    placeholder="Search requests..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    disabled={loading && requests.length === 0}
                />
            </div>

            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {filters.map((filter) => {
                    const active = status === filter.value;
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
            ) : requests.length === 0 ? (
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
                    {requests.map((request) =>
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
