import { useState } from "react";
import {
    Calendar,
    CheckCircle2,
    CircleX,
    Clock,
    FileText,
    Loader2,
    Pencil,
    ShieldCheck,
    Upload,
    AlertTriangle,
} from "lucide-react";
import type { JobRequest, JobRequestStatus } from "@/types/requisition.type";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { cancelJobRequest } from "@/services/requisition.service";
import type { AxiosError } from "axios";

import JobRequestProofSheet from "./JobRequestProofSheet";

interface JobRequestCardProps {
    request: JobRequest;
    onUpdate: (updatedRequest: JobRequest) => void;
    onEdit: (request: JobRequest) => void;
}

const statusVariant: Record<JobRequestStatus, string> = {
    pending: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-500 border-yellow-500/20",
    approved: "bg-blue-500/10 text-blue-600 dark:text-blue-500 border-blue-500/20",
    disapproved: "bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20",
    in_progress: "bg-blue-500/10 text-blue-600 dark:text-blue-500 border-blue-500/20",
    pending_verification: "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20",
    completed: "bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20",
    cancelled: "bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20",
};

const statusLabel: Record<JobRequestStatus, string> = {
    pending: "Pending",
    approved: "Approved",
    disapproved: "Disapproved",
    in_progress: "In Progress",
    pending_verification: "Awaiting Verification",
    completed: "Completed",
    cancelled: "Cancelled",
};

export default function JobRequestCard({ request, onUpdate, onEdit }: JobRequestCardProps) {
    const [isUpdating, setIsUpdating] = useState(false);
    const [showProofSheet, setShowProofSheet] = useState(false);

    const fulfillment = request.job_fulfillment;
    const proofCount = fulfillment?.proofs?.length ?? 0;

    /** The employee can upload proof once a fulfillment record exists. */
    const canSubmitProof =
        Boolean(fulfillment?.id) &&
        (request.status === "in_progress" ||
            request.status === "pending_verification");

    const handleCancel = async (e: React.MouseEvent) => {
        e.stopPropagation();

        if (!request) return;

        setIsUpdating(true);
        try {
            const response = await cancelJobRequest(request.id);
            toast.success("Job request cancelled successfully");
            onUpdate(response.data.data);
        } catch (error) {
            const axiosError = error as AxiosError;
            const data = axiosError.response?.data as { message?: string } | undefined;
            toast.error(data?.message ?? "Failed to cancel job request");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleEditClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onEdit(request);
    };

    return (
        <>
            <Card className="transition-colors hover:bg-muted/40">
                <CardContent className="space-y-4 p-4">
                    {/* Header: ID, Status, and Date */}
                    <div className="flex items-start justify-between">
                        <div>
                            <span className="text-sm font-medium text-muted-foreground uppercase">
                                #{request.id.slice(0, 8)}
                            </span>
                        </div>
                        <Badge className={statusVariant[request.status]}>
                            {statusLabel[request.status]}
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

                    {/* Approved — waiting for the admin to record a fulfillment */}
                    {request.status === "approved" && !fulfillment?.id && (
                        <p className="text-sm text-muted-foreground">
                            Approved. The admin is preparing your fulfillment
                            record — you'll be able to submit proof once it's
                            ready.
                        </p>
                    )}

                    {/* Disapproval reason */}
                    {request.status === "disapproved" && request.rejection_reason && (
                        <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/5 p-3">
                            <CircleX className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                            <div>
                                <p className="text-xs font-semibold text-red-600">
                                    Reason for disapproval
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {request.rejection_reason}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Returned for correction */}
                    {request.status === "in_progress" && request.correction_reason && (
                        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                            <div>
                                <p className="text-xs font-semibold text-amber-700 dark:text-amber-500">
                                    Returned for correction
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {request.correction_reason}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Awaiting verification */}
                    {request.status === "pending_verification" && (
                        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
                            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                            <p className="text-sm text-muted-foreground">
                                Proof submitted. The admin is verifying your
                                submission.
                            </p>
                        </div>
                    )}

                    {/* Proof thumbnails once submitted */}
                    {proofCount > 0 && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <FileText className="h-4 w-4 shrink-0" />
                            <span>{proofCount} proof file(s) submitted</span>
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-border/50">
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

                            {canSubmitProof && (
                                <Button
                                    size="sm"
                                    className="flex-1 sm:flex-none text-sm h-8"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setShowProofSheet(true);
                                    }}
                                    disabled={isUpdating || !fulfillment?.id}
                                >
                                    <Upload className="h-4 w-4 mr-1" />
                                    {request.status === "pending_verification"
                                        ? "Add More Proof"
                                        : "Submit Completion Proof"}
                                </Button>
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

            {showProofSheet && fulfillment?.id && (
                <JobRequestProofSheet
                    request={request}
                    fulfillment={fulfillment}
                    onSuccess={() => {
                        // Refresh so the parent refetches the updated status.
                        onUpdate({ ...request, status: "pending_verification" });
                    }}
                    onOpenChange={setShowProofSheet}
                />
            )}
        </>
    );
}
