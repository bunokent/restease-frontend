import { useEffect, useState, useMemo } from "react";
import {
    Briefcase,
    Clock3,
    CheckCircle2,
    CircleX,
    Filter,
    ChevronDown,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { fetchUserJobRequests } from "@/services/requisition.service";
import type { JobRequest } from "@/types/requisition.type";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

import JobRequestCard from "./JobRequestCard";
import JobRequestUpdateDialog from "./JobRequestUpdate";

const filters = [
    { value: "all", label: "All Requests", icon: Briefcase },
    { value: "pending", label: "Pending", icon: Clock3 },
    { value: "approved", label: "Approved", icon: CheckCircle2 },
    { value: "completed", label: "Completed", icon: CheckCircle2 },
    { value: "cancelled", label: "Cancelled", icon: CircleX },
    { value: "disapproved", label: "Disapproved", icon: CircleX },
] as const;

type FilterValue = typeof filters[number]["value"];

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

    // Get the current filter label
    const currentFilter = filters.find(f => f.value === filter);

    // Filter requests
    const filteredRequests = useMemo(() => {
        if (!Array.isArray(requests)) return [];

        let filtered = requests;

        // Apply status filter
        if (filter !== "all") {
            filtered = filtered.filter((request) => request.status === filter);
        }

        // Sort by created date (newest first)
        return filtered.sort((a, b) => 
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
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
            description:
                "Approved job requests will appear here.",
        },
        disapproved: {
            icon: CircleX,
            title: "No disapproved job requests",
            description:
                "You don't have any disapproved job requests.",
        },
        cancelled: {
            icon: CircleX,
            title: "No cancelled job requests",
            description:
                "You don't have any cancelled job requests.",
        },
        completed: {
            icon: CheckCircle2,
            title: "No completed job requests",
            description:
                "Completed job requests will appear here once they've been fulfilled.",
        },
    };

    const state = emptyStates[filter];
    const Icon = state.icon;

    // Handle request update - refresh the list
    const handleRequestUpdated = async () => {
        await getRequests(); // Refresh the entire list
    };

    const handleEditClick = (request: JobRequest) => {
        setEditingRequest(request);
        setEditDialogOpen(true);
    };

    // Count requests by status
    const statusCounts = useMemo(() => {
        if (!Array.isArray(requests)) return {};
        return requests.reduce((acc, req) => {
            acc[req.status] = (acc[req.status] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
    }, [requests]);

    return (
        <div className="space-y-4">
            {/* Header with filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold flex items-center gap-2">
                        <Briefcase className="h-5 w-5 text-muted-foreground" />
                        Job Requests
                        {!loading && (
                            <Badge variant="secondary" className="ml-1">
                                {filteredRequests.length}
                            </Badge>
                        )}
                    </h2>
                </div>
                
                {/* Filter Dropdown */}
                <DropdownMenu>
                    <DropdownMenuTrigger render={
                        <Button variant="outline" size="sm" className="gap-2 w-full sm:w-auto">
                            <Filter className="h-4 w-4" />
                            <span className="flex-1 text-left sm:flex-none">
                                {currentFilter?.label || "Filter"}
                            </span>
                            <ChevronDown className="h-3 w-3 opacity-50" />
                        </Button>
                    } />
                    <DropdownMenuContent className="w-56" align="end">
                        <DropdownMenuGroup>
                            <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {filters.map((filterOption) => {
                                const count = filterOption.value === "all" 
                                    ? requests.length 
                                    : (statusCounts[filterOption.value] || 0);
                                const IconComponent = filterOption.icon;
                                
                                return (
                                    <DropdownMenuItem
                                        key={filterOption.value}
                                        onClick={() => setFilter(filterOption.value)}
                                        className="flex items-center justify-between cursor-pointer"
                                    >
                                        <span className="flex items-center gap-2">
                                            <IconComponent className="h-4 w-4" />
                                            {filterOption.label}
                                        </span>
                                        {count > 0 && (
                                            <Badge variant="secondary" className="text-xs">
                                                {count}
                                            </Badge>
                                        )}
                                    </DropdownMenuItem>
                                );
                            })}
                        </DropdownMenuGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            {/* Active filter indicator */}
            {filter !== "all" && (
                <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="gap-1">
                        <Filter className="h-3 w-3" />
                        {currentFilter?.label}
                        <button
                            onClick={() => setFilter("all")}
                            className="ml-1 hover:text-foreground"
                            aria-label="Clear filter"
                        >
                            <CircleX className="h-3 w-3" />
                        </button>
                    </Badge>
                </div>
            )}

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
                // Empty State
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 sm:py-16 text-center px-4">
                    <div className="mb-4 rounded-full bg-muted p-4">
                        <Icon className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold">{state.title}</h3>
                    <p className="mt-2 max-w-xs text-sm text-muted-foreground">
                        {state.description}
                    </p>
                </div>
            ) : (
                // Request List
                <div className="space-y-3">
                    {filteredRequests.map((request) => (
                        <JobRequestCard
                            key={request.id}
                            request={request}
                            onClick={() => {
                                // Handle click - navigate or show details
                                console.log("Request clicked:", request.id);
                            }}
                            onUpdate={handleRequestUpdated}
                            onEdit={handleEditClick}
                        />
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