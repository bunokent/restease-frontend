import { useEffect, useState, useMemo } from "react";
import {
    ClipboardList,
    Clock3,
    CheckCircle2,
    CheckCheck,
    CircleX,
    XCircle,
} from "lucide-react";

import RequestCard from "./RequestCard";

import { useAuth } from "@/contexts/AuthContext";
import { fetchUserRequests } from "@/services/requisition.service";
import type { Request } from "@/types/requisition.type";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

import RequestDetailsModal from "./RequestDetailsModal";

const filters = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "declined", label: "Declined" },
    { value: "cancelled", label: "Cancelled" },
    { value: "completed", label: "Completed" },
] as const;

type FilterValue = (typeof filters)[number]["value"];

export default function ItemRequests() {
    const { user } = useAuth();

    const [requests, setRequests] = useState<Request[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<FilterValue>("all");

    const [selectedRequestId, setSelectedRequestId] = useState<string | "">("");
    const [sheetOpen, setSheetOpen] = useState(false);

    useEffect(() => {
        if (!user) return;
        getRequests();
    }, [user]);

    async function getRequests() {
        setLoading(true);
        try {
            const response = await fetchUserRequests(user!.id);
            setRequests(response.data);
        } catch (error) {
            const axiosError = error as AxiosError;
            toast.error(
                // @ts-expect-error
                axiosError.response?.data.message ??
                    "Failed to load item requests."
            );
        } finally {
            setLoading(false);
        }
    }

    // Counts per status — computed once, used in dropdown + empty states
    const statusCounts = useMemo(() => {
        if (!Array.isArray(requests)) return {} as Record<string, number>;
        return requests.reduce((acc, req) => {
            acc[req.status] = (acc[req.status] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
    }, [requests]);

    const filteredRequests = useMemo(() => {
        if (!Array.isArray(requests)) return [];

        let filtered = requests;
        if (filter !== "all") {
            filtered = filtered.filter((request) => request.status === filter);
        }

        return filtered.sort(
            (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
        );
    }, [requests, filter]);

    function openRequest(request: Request) {
        setSelectedRequestId(request.id);
        setSheetOpen(true);
    }

    const emptyStates = {
        all: {
            icon: ClipboardList,
            title: "No item requests yet",
            description:
                "You haven't submitted any item requests yet. Create your first request from the New Request tab.",
        },
        pending: {
            icon: Clock3,
            title: "No pending item requests",
            description:
                "You don't have any item requests waiting for approval.",
        },
        approved: {
            icon: CheckCircle2,
            title: "No approved item requests",
            description: "Approved item requests will appear here.",
        },
        declined: {
            icon: XCircle,
            title: "No declined item requests",
            description: "You don't have any declined item requests.",
        },
        cancelled: {
            icon: CircleX,
            title: "No cancelled item requests",
            description: "You don't have any cancelled item requests.",
        },
        completed: {
            icon: CheckCheck,
            title: "No completed item requests",
            description:
                "Completed item requests will appear here once they've been fulfilled.",
        },
    };

    const state = emptyStates[filter];
    const EmptyIcon = state.icon;

    return (
        <div className="space-y-3">
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {filters.map((f) => {
                    const active = filter === f.value;
                    const count =
                        f.value === "all"
                            ? requests.length
                            : statusCounts[f.value] || 0;
                    return (
                        <button
                            key={f.value}
                            type="button"
                            onClick={() => setFilter(f.value)}
                            className={cn(
                                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
                                active
                                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                    : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                            )}
                        >
                            {f.label}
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
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div key={index} className="rounded-xl border p-4">
                            <div className="space-y-4">
                                <div className="flex items-start justify-between">
                                    <div className="space-y-2">
                                        <Skeleton className="h-3 w-20" />
                                        <Skeleton className="h-5 w-36" />
                                    </div>
                                    <Skeleton className="h-6 w-20 rounded-full" />
                                </div>
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-4 w-4 rounded-full" />
                                    <Skeleton className="h-4 w-32" />
                                </div>
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-full" />
                                    <Skeleton className="h-4 w-3/4" />
                                    <Skeleton className="h-4 w-1/2" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : filteredRequests.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-16 text-center">
                    <div className="mb-4 rounded-full bg-muted p-4">
                        <EmptyIcon className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-semibold">{state.title}</h3>
                    <p className="mt-2 max-w-xs text-sm text-muted-foreground">
                        {state.description}
                    </p>
                    {filter !== "all" && (
                        <Button
                            variant="outline"
                            size="sm"
                            className="mt-4"
                            onClick={() => setFilter("all")}
                        >
                            Show all requests
                        </Button>
                    )}
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredRequests.map((request) => (
                        <div key={request.id} className="rounded-xl border p-4">
                            <RequestCard
                                request={request}
                                onClick={() => openRequest(request)}
                            />
                        </div>
                    ))}
                </div>
            )}

            <RequestDetailsModal
                requestId={selectedRequestId}
                open={sheetOpen}
                onOpenChange={(open) => {
                    setSheetOpen(open);
                    if (!open) {
                        setSelectedRequestId("");
                    }
                }}
                onCancelled={getRequests}
            />
        </div>
    );
}