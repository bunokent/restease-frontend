import { useEffect, useState, useMemo } from "react";
import {
    Briefcase,
    Clock3,
    CheckCircle2,
    CircleX,
    CheckCheck,
    XCircle,
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { fetchUserJobRequests } from "@/services/requisition.service";
import type { JobRequest } from "@/types/requisition.type";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

import JobRequestCard from "./JobRequestCard";
import JobRequestUpdateDialog from "./JobRequestUpdate";

const filters = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "disapproved", label: "Disapproved" },
    { value: "in_progress", label: "In Progress" },
    { value: "pending_verification", label: "Verify" },
    { value: "cancelled", label: "Cancelled" },
    { value: "completed", label: "Completed" },
] as const;

type FilterValue = (typeof filters)[number]["value"];

export default function JobRequests() {
    const { user } = useAuth();

    const [requests, setRequests] = useState<JobRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<FilterValue>("all");
    const [editingRequest, setEditingRequest] = useState<JobRequest | null>(null);
    const [editDialogOpen, setEditDialogOpen] = useState(false);

    useEffect(() => {
        if (!user) return;
        getRequests();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    async function getRequests() {
        setLoading(true);
        try {
            const response = await fetchUserJobRequests(user!.id);
            const jobRequests = response.data.data || [];
            setRequests(jobRequests);
        } catch (error) {
            const axiosError = error as AxiosError;
            toast.error(
                // @ts-expect-error
                axiosError.response?.data.message ??
                    "Failed to load job requests."
            );
            setRequests([]);
        } finally {
            setLoading(false);
        }
    }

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

    const emptyStates = {
        all: {
            icon: Briefcase,
            title: "No job requests yet",
            description:
                "You haven't submitted any job requests yet. Create your first job request from the New Request tab.",
        },
        pending: {
            icon: Clock3,
            title: "No pending job requests",
            description:
                "You don't have any job requests waiting for approval.",
        },
        approved: {
            icon: CheckCircle2,
            title: "No approved job requests",
            description: "Approved job requests will appear here.",
        },
        disapproved: {
            icon: XCircle,
            title: "No disapproved job requests",
            description: "You don't have any disapproved job requests.",
        },
        in_progress: {
            icon: Clock3,
            title: "No in-progress job requests",
            description:
                "Approved requests awaiting completion will appear here.",
        },
        pending_verification: {
            icon: Clock3,
            title: "Nothing awaiting verification",
            description:
                "Requests you've submitted proof for will appear here.",
        },
        cancelled: {
            icon: CircleX,
            title: "No cancelled job requests",
            description: "You don't have any cancelled job requests.",
        },
        completed: {
            icon: CheckCheck,
            title: "No completed job requests",
            description:
                "Completed job requests will appear here once they've been fulfilled.",
        },
    };

    const state = emptyStates[filter];
    const EmptyIcon = state.icon;

    const handleRequestUpdated = async () => {
        await getRequests();
    };

    const handleEditClick = (request: JobRequest) => {
        setEditingRequest(request);
        setEditDialogOpen(true);
    };

    return (
        <div className="space-y-3">
            {/* Horizontal pill filter tabs */}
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

            {/* Loading State */}
            {loading ? (
                <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, index) => (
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
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : filteredRequests.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-12 text-center sm:py-16">
                    <div className="mb-4 rounded-full bg-muted p-4">
                        <EmptyIcon className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-base font-semibold sm:text-lg">
                        {state.title}
                    </h3>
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
                            <JobRequestCard
                                request={request}
                                onUpdate={handleRequestUpdated}
                                onEdit={handleEditClick}
                            />
                        </div>
                    ))}
                </div>
            )}

            {/* Update Dialog */}
            <JobRequestUpdateDialog
                request={editingRequest}
                open={editDialogOpen}
                onOpenChange={setEditDialogOpen}
                onUpdate={handleRequestUpdated}
            />
        </div>
    );
}