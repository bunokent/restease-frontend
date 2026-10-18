import { useEffect, useState, useMemo } from "react";
import {
    Briefcase,
    Clock3,
    CheckCircle2,
    CircleX,
    ClipboardList,
    CheckCheck,
    XCircle,
    Filter,
    ChevronDown,
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { fetchUserJobRequests } from "@/services/requisition.service";
import type { JobRequest } from "@/types/requisition.type";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

import JobRequestCard from "./JobRequestCard";
import JobRequestUpdateDialog from "./JobRequestUpdate";

const filters = [
    {
        value: "all",
        label: "All",
        icon: ClipboardList,
        accent: "bg-foreground/60",
        text: "text-foreground",
        tint: "bg-foreground/5 data-[highlighted]:bg-foreground/10",
    },
    {
        value: "pending",
        label: "Pending",
        icon: Clock3,
        accent: "bg-amber-500",
        text: "text-amber-600 dark:text-amber-400",
        tint: "bg-amber-500/8 data-[highlighted]:bg-amber-500/15",
    },
    {
        value: "approved",
        label: "Approved",
        icon: CheckCircle2,
        accent: "bg-blue-500",
        text: "text-blue-600 dark:text-blue-400",
        tint: "bg-blue-500/8 data-[highlighted]:bg-blue-500/15",
    },
    {
        value: "disapproved",
        label: "Disapproved",
        icon: XCircle,
        accent: "bg-red-500",
        text: "text-red-600 dark:text-red-400",
        tint: "bg-red-500/8 data-[highlighted]:bg-red-500/15",
    },
    {
        value: "in_progress",
        label: "In Progress",
        icon: Clock3,
        accent: "bg-sky-500",
        text: "text-sky-600 dark:text-sky-400",
        tint: "bg-sky-500/8 data-[highlighted]:bg-sky-500/15",
    },
    {
        value: "pending_verification",
        label: "Verify",
        icon: Clock3,
        accent: "bg-amber-500",
        text: "text-amber-600 dark:text-amber-400",
        tint: "bg-amber-500/8 data-[highlighted]:bg-amber-500/15",
    },
    {
        value: "cancelled",
        label: "Cancelled",
        icon: CircleX,
        accent: "bg-zinc-400",
        text: "text-zinc-500 dark:text-zinc-400",
        tint: "bg-zinc-500/8 data-[highlighted]:bg-zinc-500/15",
    },
    {
        value: "completed",
        label: "Completed",
        icon: CheckCheck,
        accent: "bg-emerald-500",
        text: "text-emerald-600 dark:text-emerald-400",
        tint: "bg-emerald-500/8 data-[highlighted]:bg-emerald-500/15",
    },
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

    // Counts per status — computed once, used in dropdown + active label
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

    const activeFilter =
        filters.find((f) => f.value === filter) ?? filters[0];
    const activeCount =
        filter === "all" ? requests.length : statusCounts[filter] || 0;

    const handleRequestUpdated = async () => {
        await getRequests();
    };

    const handleEditClick = (request: JobRequest) => {
        setEditingRequest(request);
        setEditDialogOpen(true);
    };

    return (
        <div className="space-y-3">
            {/* Compact status filter row */}
            <div className="flex items-center gap-2">
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-8 gap-1.5 text-xs flex-1 justify-start"
                            />
                        }
                    >
                        <Filter className="h-3.5 w-3.5 text-muted-foreground" />

                        {/* Active label with color carried by the text itself */}
                        <span
                            className={cn(
                                "font-medium truncate",
                                activeFilter.text
                            )}
                        >
                            {activeFilter.label}
                        </span>

                        <span className="text-muted-foreground shrink-0">
                            {activeCount}
                        </span>

                        <ChevronDown className="h-3.5 w-3.5 opacity-50 ml-auto shrink-0" />
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="start" className="w-52 p-1">
                        {filters.map((f) => {
                            const Icon = f.icon;
                            const count =
                                f.value === "all"
                                    ? requests.length
                                    : statusCounts[f.value] || 0;
                            const isActive = filter === f.value;

                            return (
                                <DropdownMenuItem
                                    key={f.value}
                                    onClick={() => setFilter(f.value)}
                                    className={cn(
                                        "relative gap-2.5 pl-3 pr-2 py-2 cursor-pointer",
                                        "transition-colors duration-100",
                                        
                                        isActive ? f.tint : "bg-transparent",
                                        
                                        !isActive &&
                                            "`data-highlighted:bg-muted/60`"
                                    )}
                                >
                                    {/* Left accent bar — visible only when active */}
                                    {isActive && (
                                        <span
                                            className={cn(
                                                "absolute left-0 top-1/2 -translate-y-1/2",
                                                "h-4 `w-[3px]` rounded-r-full",
                                                f.accent
                                            )}
                                        />
                                    )}

                                    <Icon
                                        className={cn(
                                            "h-3.5 w-3.5 shrink-0",
                                            isActive
                                                ? f.text
                                                : "text-muted-foreground"
                                        )}
                                    />

                                    <span
                                        className={cn(
                                            "flex-1 text-sm",
                                            isActive
                                                ? cn("font-medium", f.text)
                                                : "text-foreground/80"
                                        )}
                                    >
                                        {f.label}
                                    </span>

                                    <span
                                        className={cn(
                                            "text-xs tabular-nums shrink-0",
                                            isActive
                                                ? cn("font-medium", f.text)
                                                : "text-muted-foreground/70"
                                        )}
                                    >
                                        {count}
                                    </span>
                                </DropdownMenuItem>
                            );
                        })}
                    </DropdownMenuContent>
                </DropdownMenu>

                {filter !== "all" && (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-xs text-muted-foreground hover:text-foreground"
                        onClick={() => setFilter("all")}
                    >
                        Clear
                    </Button>
                )}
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