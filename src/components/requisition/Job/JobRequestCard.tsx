import { useState } from "react";
import {
    Calendar,
    CheckCircle2,
    CircleX,
    Loader2,
    Pencil,
    Clock,
} from "lucide-react";
import type { JobRequest } from "@/types/requisition.type";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { cancelJobRequest, updateJobRequest } from "@/services/requisition.service";
import type { AxiosError } from "axios";

interface JobRequestCardProps {
    request: JobRequest;
    onUpdate: (updatedRequest: JobRequest) => void;
    onEdit: (request: JobRequest) => void;
}

const statusVariant = {
    pending: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-500 border-yellow-500/20",
    approved: "bg-blue-500/10 text-blue-600 dark:text-blue-500 border-blue-500/20",
    disapproved: "bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20",
    completed: "bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20",
    cancelled: "bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20",
};

export default function JobRequestCard({ request, onUpdate, onEdit }: JobRequestCardProps) {
    const [isUpdating, setIsUpdating] = useState(false);

    const handleCancel = async (e: React.MouseEvent) => {
        e.stopPropagation();
        
        if (!request) return;
        
        setIsUpdating(true);
        try {
            const response = await cancelJobRequest(request.id);
            toast.success("Job request cancelled successfully");
            onUpdate(response.data);
        } catch (error) {
            const axiosError = error as AxiosError;
            toast.error(
                // @ts-expect-error
                axiosError.response?.data.message ?? "Failed to cancel job request"
            );
        } finally {
            setIsUpdating(false);
        }
    };

    const handleComplete = async (e: React.MouseEvent) => {
        e.stopPropagation();
        
        if (!request) return;
        
        setIsUpdating(true);
        try {
            const response = await updateJobRequest(request.id, { status: 'completed' });
            toast.success("Job request completed successfully");
            onUpdate(response.data);
        } catch (error) {
            const axiosError = error as AxiosError;
            toast.error(
                // @ts-expect-error
                axiosError.response?.data.message ?? "Failed to complete job request"
            );
        } finally {
            setIsUpdating(false);
        }
    };

    const handleEditClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onEdit(request);
    };

    return (
        <Card className="transition-colors hover:bg-muted/40">
            <CardContent className="space-y-4 p-4">
                {/* Header: ID, Status, and Date */}
                <div className="flex items-start justify-between">
                    <div>
                        <span className="text-sm font-medium text-muted-foreground uppercase">
                            #{request.id.slice(0, 8)}
                        </span>
                    </div>
                    <Badge
                        className={
                            statusVariant[
                                request.status as keyof typeof statusVariant
                            ]
                        }
                    >
                        <p className="capitalize">{request.status}</p>
                    </Badge>
                </div>

                {/* Created by */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>
                        {new Date(request.created_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                        })}
                    </span>
                </div>

                {/* Title */}
                <h3 className="font-semibold">
                    {request.job_type?.name || "Job Request"}
                </h3>

                {/* Description */}
                {request.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                        {request.description}
                    </p>
                )}

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4 shrink-0" />
                    <p>Needed by </p>
                    <span>
                        {request.needed_at
                            ? new Date(request.needed_at).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                            })
                            : "Not set"}
                    </span>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-border/50">
                    {/* Status-based action buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                        {request.status === 'pending' && (
                            <>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 sm:flex-none text-sm h-8"
                                    onClick={handleEditClick}
                                    disabled={isUpdating}
                                >
                                    <Pencil className="h-4 w-4 mr-1" />
                                    Edit
                                </Button>
                                <Button
                                    variant="destructive"
                                    size="sm"
                                    className="flex-1 sm:flex-none text-sm h-8"
                                    onClick={handleCancel}
                                    disabled={isUpdating}
                                >
                                    {isUpdating ? (
                                        <Loader2 className="h-4 w-4 animate-spin mr-1" />
                                    ) : (
                                        <CircleX className="h-4 w-4 mr-1" />
                                    )}
                                    Cancel
                                </Button>
                            </>
                        )}

                        {request.status === 'approved' && (
                            <>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 sm:flex-none text-sm h-8 border-green-500/30 text-green-600 hover:bg-green-500/10"
                                    onClick={handleComplete}
                                    disabled={isUpdating}
                                >
                                    {isUpdating ? (
                                        <Loader2 className="h-4 w-4 animate-spin mr-1" />
                                    ) : (
                                        <CheckCircle2 className="h-4 w-4 mr-1" />
                                    )}
                                    Mark as Completed
                                </Button>
                            </>
                        )}

                        {request.status === 'completed' && (
                            <Badge variant="outline" className="text-sm border-green-500/30 text-green-600">
                                <CheckCircle2 className="h-4 w-4 mr-1" />
                                Completed
                            </Badge>
                        )}

                        {request.status === 'cancelled' && (
                            <Badge variant="outline" className="text-sm border-red-500/30 text-red-600">
                                <CircleX className="h-4 w-4 mr-1" />
                                Cancelled
                            </Badge>
                        )}

                        {request.status === 'disapproved' && (
                            <Badge variant="outline" className="text-sm border-red-500/30 text-red-600">
                                <CircleX className="h-4 w-4 mr-1" />
                                Disapproved
                            </Badge>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}