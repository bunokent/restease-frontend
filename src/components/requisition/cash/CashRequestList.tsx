import { useCallback, useEffect, useMemo, useState } from "react";
import { Inbox, Loader2, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import {
    fetchCashDisbursementRequests,
    fetchCashReimbursementRequests,
} from "@/services/requisition.service";
import type {
    CashDisbursementRequest,
    CashRequest,
    CashRequestKind,
    CashRequestStats,
    CashReimbursementRequest,
} from "@/types/requisition.type";

import { toast } from "sonner";

import CashRequestCard from "./CashRequestCard";
import CashRequestDetailsDialog from "./CashRequestDetailsDialog";
import { cashStatusStyle, releaseStatusForKind } from "./constants";

interface Props {
    kind: CashRequestKind;
    scope?: "mine" | "all";
    canReview?: boolean;
    currentUserId?: string;
}

const EMPTY_STATS: CashRequestStats = {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
};

export default function CashRequestList({
    kind,
    scope = "mine",
    canReview = false,
    currentUserId,
}: Props) {
    const releaseStatus = releaseStatusForKind(kind);

    const filters = useMemo(
        () => [
            { value: "all", label: "All" },
            { value: "pending", label: "Pending" },
            { value: "approved", label: "Approved" },
            { value: "rejected", label: "Rejected" },
            {
                value: releaseStatus,
                label: releaseStatus === "disbursed" ? "Disbursed" : "Paid",
            },
            { value: "cancelled", label: "Cancelled" },
        ],
        [releaseStatus]
    );

    const [requests, setRequests] = useState<CashRequest[]>([]);
    const [stats, setStats] = useState<CashRequestStats>(EMPTY_STATS);
    const [status, setStatus] = useState("all");
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<CashRequest | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const params = {
                scope,
                status,
                search: search || undefined,
            };

            const data =
                kind === "disbursement"
                    ? await fetchCashDisbursementRequests(params)
                    : await fetchCashReimbursementRequests(params);

            setRequests(data.requests);
            setStats(data.stats);
        } catch (error) {
            console.error(error);
            toast.error("Failed to load cash requests.");
        } finally {
            setLoading(false);
        }
    }, [kind, scope, status, search]);

    useEffect(() => {
        load();
    }, [load]);

    const releasedCount = stats[releaseStatus] ?? 0;

    return (
        <div className="space-y-4">
            {/* Stats */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <StatTile label="Total" value={stats.total} />
                <StatTile label="Pending" value={stats.pending} tone="pending" />
                <StatTile
                    label="Approved"
                    value={stats.approved}
                    tone="approved"
                />
                <StatTile
                    label={
                        releaseStatus === "disbursed" ? "Disbursed" : "Paid"
                    }
                    value={releasedCount}
                    tone="released"
                />
            </div>

            {/* Search + filters */}
            <div className="space-y-3">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        className="pl-9"
                        placeholder="Search by number or description..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <div className="flex flex-wrap gap-2">
                    {filters.map((filter) => (
                        <Button
                            key={filter.value}
                            type="button"
                            size="sm"
                            variant={status === filter.value ? "default" : "outline"}
                            className="h-7 px-3 text-xs"
                            onClick={() => setStatus(filter.value)}
                        >
                            {filter.label}
                        </Button>
                    ))}
                </div>
            </div>

            {/* List */}
            {loading ? (
                <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <Skeleton key={index} className="h-24 w-full rounded-lg" />
                    ))}
                </div>
            ) : requests.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-12 text-center">
                    <Inbox className="h-8 w-8 text-muted-foreground" />
                    <p className="text-sm font-medium">No requests found</p>
                    <p className="text-xs text-muted-foreground">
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

            {loading && requests.length > 0 && (
                <div className="flex justify-center">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
            )}

            {/* Details */}
            {selected && kind === "disbursement" && (
                <CashRequestDetailsDialog
                    kind="disbursement"
                    request={selected as CashDisbursementRequest}
                    currentUserId={currentUserId}
                    canReview={canReview}
                    onChanged={load}
                    onOpenChange={(open) => !open && setSelected(null)}
                />
            )}
            {selected && kind === "reimbursement" && (
                <CashRequestDetailsDialog
                    kind="reimbursement"
                    request={selected as CashReimbursementRequest}
                    currentUserId={currentUserId}
                    canReview={canReview}
                    onChanged={load}
                    onOpenChange={(open) => !open && setSelected(null)}
                />
            )}
        </div>
    );
}

function StatTile({
    label,
    value,
    tone,
}: {
    label: string;
    value: number;
    tone?: "pending" | "approved" | "released";
}) {
    const toneClass =
        tone === "pending"
            ? cashStatusStyle("pending").className
            : tone === "approved"
              ? cashStatusStyle("approved").className
              : tone === "released"
                ? "bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20"
                : "bg-muted";

    return (
        <div className={cn("rounded-lg border p-3", toneClass)}>
            <p className="text-lg font-semibold leading-none">{value}</p>
            <p className="mt-1 text-xs font-medium">{label}</p>
        </div>
    );
}
