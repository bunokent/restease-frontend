import { useState } from "react";
import {
    Clock3,
    Calendar,
    CheckCircle2,
    CircleX,
    Loader2,
    Pencil,
} from "lucide-react";
import type { JobRequest } from "@/types/requisition.type";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cancelJobRequest, updateJobRequest } from "@/services/requisition.service";
import type { AxiosError } from "axios";

interface JobRequestCardProps {
    request: JobRequest;
    onClick: () => void;
    onUpdate: (updatedRequest: JobRequest) => void;
    onEdit: (request: JobRequest) => void;
}

const getStatusColor = (status: string) => {
    switch (status) {
        case 'pending':
            return 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-500 border-yellow-500/20';
        case 'approved':
            return 'bg-blue-500/10 text-blue-600 dark:text-blue-500 border-blue-500/20';
        case 'completed':
            return 'bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20';
        case 'cancelled':
            return 'bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20';
        case 'disapproved':
            return 'bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20';
        default:
            return 'bg-gray-500/10 text-gray-600 dark:text-gray-500 border-gray-500/20';
    }
};

const getStatusBadgeIcon = (status: string) => {
    switch (status) {
        case 'pending':
            return <Clock3 className="h-3 w-3" />;
        case 'approved':
            return <CheckCircle2 className="h-3 w-3" />;
        case 'completed':
            return <CheckCircle2 className="h-3 w-3" />;
        case 'cancelled':
            return <CircleX className="h-3 w-3" />;
        case 'disapproved':
            return <CircleX className="h-3 w-3" />;
        default:
            return null;
    }
};

export default function JobRequestCard({ request, onClick, onUpdate, onEdit }: JobRequestCardProps) {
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
        <div
            className="group rounded-xl border p-3 sm:p-4 hover:shadow-md transition-all duration-200 hover:border-primary/50 active:scale-[0.98] sm:active:scale-[0.99]"
            onClick={onClick}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onClick();
                }
            }}
        >
            <div className="flex flex-col gap-3">
                {/* Header: ID, Status, and Date */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-muted-foreground uppercase">
                            #{request.id.slice(0, 8)}
                        </span>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${getStatusColor(request.status)}`}>
                            {getStatusBadgeIcon(request.status)}
                            {request.status}
                        </span>
                    </div>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {new Date(request.created_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                        })}
                    </span>
                </div>

                {/* Title */}
                <h3 className="text-base sm:text-lg font-semibold line-clamp-2">
                    {request.job_type?.name || "Job Request"}
                </h3>

                {/* Description */}
                {request.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                        {request.description}
                    </p>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50">
                    {/* Status-based action buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                        {request.status === 'pending' && (
                            <>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 sm:flex-none text-xs h-8"
                                    onClick={handleEditClick}
                                    disabled={isUpdating}
                                >
                                    <Pencil className="h-3 w-3 mr-1" />
                                    Edit
                                </Button>
                                <Button
                                    variant="destructive"
                                    size="sm"
                                    className="flex-1 sm:flex-none text-xs h-8"
                                    onClick={handleCancel}
                                    disabled={isUpdating}
                                >
                                    {isUpdating ? (
                                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                    ) : (
                                        <CircleX className="h-3 w-3 mr-1" />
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
                                    className="flex-1 sm:flex-none text-xs h-8 border-green-500/30 text-green-600 hover:bg-green-500/10"
                                    onClick={handleComplete}
                                    disabled={isUpdating}
                                >
                                    {isUpdating ? (
                                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                    ) : (
                                        <CheckCircle2 className="h-3 w-3 mr-1" />
                                    )}
                                    Mark as Completed
                                </Button>
                            </>
                        )}

                        {request.status === 'completed' && (
                            <Badge variant="outline" className="text-xs border-green-500/30 text-green-600">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Completed
                            </Badge>
                        )}

                        {request.status === 'cancelled' && (
                            <Badge variant="outline" className="text-xs border-red-500/30 text-red-600">
                                <CircleX className="h-3 w-3 mr-1" />
                                Cancelled
                            </Badge>
                        )}

                        {request.status === 'disapproved' && (
                            <Badge variant="outline" className="text-xs border-red-500/30 text-red-600">
                                <CircleX className="h-3 w-3 mr-1" />
                                Disapproved
                            </Badge>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}