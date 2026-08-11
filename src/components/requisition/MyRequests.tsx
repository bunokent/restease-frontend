import { useEffect, useState } from "react";
import {
    ClipboardList,
    Clock3,
    CheckCircle2,
    CircleX,
} from "lucide-react";

import RequestCard from "./RequestCard";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { fetchUserRequests } from "@/services/requisition.service";
import type { Request } from "@/types/requisition.type";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

import RequestDetailsSheet from "./RequestDetailsSheet";

const filters = [
    "all",
    "pending",
    "completed",
    "cancelled",
] as const;

export default function MyRequests() {
    const { user } = useAuth();

    const [requests, setRequests] = useState<Request[]>([]);
    const [loading, setLoading] = useState(true);

    const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);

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
                    "Failed to load requests."
            );
        } finally {
            setLoading(false);
        }
    }
    
    const [filter, setFilter] = useState<
        (typeof filters)[number]
    >("all");

    function openRequest(request: Request) {
        setSelectedRequest(request);
        setSheetOpen(true);
    }

    const filteredRequests =
        filter === "all"
            ? requests
            : requests.filter((request) => request.status === filter);

    const emptyStates = {
        all: {
            icon: ClipboardList,
            title: "No requests yet",
            description:
                "You haven't submitted any requests yet. Create your first request from the New Request tab.",
        },
        pending: {
            icon: Clock3,
            title: "No pending requests",
            description:
                "You don't have any requests waiting for approval.",
        },
        completed: {
            icon: CheckCircle2,
            title: "No completed requests",
            description:
                "Completed requests will appear here once they've been fulfilled.",
        },
        cancelled: {
            icon: CircleX,
            title: "No cancelled requests",
            description:
                "You don't have any cancelled requests.",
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

    return (
        <div className="space-y-4">
            <div className="flex gap-2 overflow-x-auto pb-1">
                {filters.map((status) => (
                    <Button
                        key={status}
                        size="sm"
                        variant={
                            filter === status
                                ? "default"
                                : "outline"
                        }
                        onClick={() => setFilter(status)}
                        className="whitespace-nowrap capitalize"
                    >
                        {status}
                    </Button>
                ))}
            </div>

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
                request={selectedRequest}
                open={sheetOpen}
                onOpenChange={setSheetOpen}
                onCancelled={getRequests}
                onUpdated={handleRequestUpdated}
            />
        </div>
    );
}