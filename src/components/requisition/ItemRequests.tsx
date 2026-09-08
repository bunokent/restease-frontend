// ItemRequests.tsx - Updated with URL params
import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom"; // Add this import
import {
    ClipboardList,
    Clock3,
    CheckCircle2,
    CircleX,
    Filter,
    ChevronDown,
    XCircle,
} from "lucide-react";

import RequestCard from "./RequestCard";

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
import { fetchUserRequests } from "@/services/requisition.service";
import type { Request } from "@/types/requisition.type";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

import RequestDetailsSheet from "./RequestDetailsSheet";

const filters = [
    { value: "all", label: "All Requests", icon: ClipboardList },
    { value: "pending", label: "Pending", icon: Clock3 },
    { value: "approved", label: "Approved", icon: CheckCircle2 },
    { value: "declined", label: "Declined", icon: XCircle },
    { value: "cancelled", label: "Cancelled", icon: CircleX },
    { value: "completed", label: "Completed", icon: CheckCircle2 },
] as const;

type FilterValue = typeof filters[number]["value"];

export default function ItemRequests() {
    const { user } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams(); // ✅ Add this

    const [requests, setRequests] = useState<Request[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<FilterValue>("all");

    //  Initialize selectedRequestId from URL
    const [selectedRequestId, setSelectedRequestId] = useState<string | "">(() => {
        return searchParams.get("requestId") || "";
    });
    
    const [sheetOpen, setSheetOpen] = useState(() => {
        return searchParams.has("requestId");
    });

    useEffect(() => {
        if (!user) return;
        getRequests();
    }, [user]);

    // Sync URL with sheet state
    useEffect(() => {
        if (sheetOpen && selectedRequestId) {
            setSearchParams(
                (prev) => {
                    const params = new URLSearchParams(prev);
                    params.set("requestId", selectedRequestId);
                    // Keep tab and type params
                    if (!params.has("tab")) params.set("tab", "requests");
                    if (!params.has("type")) params.set("type", "items");
                    return params;
                },
                { replace: true }
            );
        } else {
            setSearchParams(
                (prev) => {
                    const params = new URLSearchParams(prev);
                    params.delete("requestId");
                    // Keep tab and type params
                    if (!params.has("tab")) params.set("tab", "requests");
                    if (!params.has("type")) params.set("type", "items");
                    return params;
                },
                { replace: true }
            );
        }
    }, [sheetOpen, selectedRequestId, setSearchParams]);

    async function getRequests() {
        setLoading(true);

        try {
            const response = await fetchUserRequests(user!.id);
            setRequests(response.data);
            
            // If there's a requestId in URL, verify it exists in the list
            const urlRequestId = searchParams.get("requestId");
            if (urlRequestId) {
                const requestExists = response.data.some((req: Request) => req.id === urlRequestId);
                if (!requestExists) {
                    // If request doesn't exist, close the sheet
                    setSheetOpen(false);
                    setSelectedRequestId("");
                }
            }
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
            description:
                "Approved item requests will appear here.",
        },
        declined: {
            icon: XCircle,
            title: "No declined item requests",
            description:
                "You don't have any declined item requests.",
        },
        cancelled: {
            icon: CircleX,
            title: "No cancelled item requests",
            description:
                "You don't have any cancelled item requests.",
        },
        completed: {
            icon: CheckCircle2,
            title: "No completed item requests",
            description:
                "Completed item requests will appear here once they've been fulfilled.",
        },
    };

    const state = emptyStates[filter];
    const Icon = state.icon;

    const handleRequestUpdated = async (updatedRequest: Request) => {
        // Update the request in the list without refreshing
        setRequests(prevRequests => 
            prevRequests.map(req => 
                req.id === updatedRequest.id ? updatedRequest : req
            )
        );
        
        // Optionally, you can also refresh the list from the API
        await getRequests();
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
                        <ClipboardList className="h-5 w-5 text-muted-foreground" />
                        Item Requests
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

            {loading ? (
                <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div
                            key={index}
                            className="rounded-xl border p-4"
                        >
                            <div className="space-y-4">
                                {/* Header */}
                                <div className="flex items-start justify-between">
                                    <div className="space-y-2">
                                        <Skeleton className="h-3 w-20" />
                                        <Skeleton className="h-5 w-36" />
                                    </div>

                                    <Skeleton className="h-6 w-20 rounded-full" />
                                </div>

                                {/* Date */}
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-4 w-4 rounded-full" />
                                    <Skeleton className="h-4 w-32" />
                                </div>

                                {/* Items */}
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
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
                    <div className="mb-4 rounded-full bg-muted p-4">
                        <Icon className="h-8 w-8 text-muted-foreground" />
                    </div>

                    <h3 className="text-lg font-semibold">
                        {state.title}
                    </h3>

                    <p className="mt-2 max-w-xs text-sm text-muted-foreground">
                        {state.description}
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredRequests.map((request) => (
                        <div
                            key={request.id}
                            className="rounded-xl border p-4"
                        >
                            <RequestCard
                                key={request.id}
                                request={request}
                                onClick={() => openRequest(request)}
                            />
                        </div>
                    ))}
                </div>
            )}
            
            <RequestDetailsSheet
                requestId={selectedRequestId}
                open={sheetOpen}
                onOpenChange={(open) => {
                    setSheetOpen(open);
                    if (!open) {
                        setSelectedRequestId("");
                    }
                }}
                onCancelled={getRequests}
                onUpdated={handleRequestUpdated}
            />
        </div>
    );
}