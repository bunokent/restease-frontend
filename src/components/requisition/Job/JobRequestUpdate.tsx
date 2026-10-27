import { useState, useEffect } from "react";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import type { JobRequest } from "@/types/requisition.type";
import { toast } from "sonner";
import { updateJobRequest } from "@/services/requisition.service";
import type { AxiosError } from "axios";

interface JobRequestUpdateProps {
    request: JobRequest | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onUpdate: () => Promise<void>;
}

export default function JobRequestUpdate({
    request,
    open,
    onOpenChange,
    onUpdate,
}: JobRequestUpdateProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        job_type: "",
        description: "",
        needed_at: "",
        emp_role: "",
    });

    // Set form data when request changes
    useEffect(() => {
        if (request) {
            setFormData({
                job_type: request.job_type || "",
                description: request.description || "",
                needed_at: request.needed_at || "",
                emp_role: request.emp_role || "",
            });
        }
    }, [request]);

    if (!request) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const updateData = {
                job_type: formData.job_type,
                description: formData.description,
                needed_at: formData.needed_at || null,
                emp_role: formData.emp_role,
            };

            await updateJobRequest(request.id, updateData);
            toast.success("Job request updated successfully");
            await onUpdate();
            onOpenChange(false);
        } catch (error) {
            const axiosError = error as AxiosError;
            toast.error(
                // @ts-expect-error
                axiosError.response?.data.message ?? "Failed to update job request"
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="bottom" className="mx-4 mb-4 max-h-[90vh] rounded-3xl overflow-y-auto px-6 py-4">
                <SheetHeader>
                    <SheetTitle>Update Job Request</SheetTitle>
                    <SheetDescription>
                        Update the details of your job request.
                    </SheetDescription>
                </SheetHeader>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    {/* Job Type */}
                    <div className="space-y-2">
                        <Label>Job Type *</Label>
                        <Input
                            type="text"
                            value={formData.job_type}
                            onChange={(e) =>
                                setFormData({ ...formData, job_type: e.target.value })
                            }
                            disabled={isLoading}
                            placeholder="e.g. IT Support, Facilities Maintenance"
                        />
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                        <Label>Description *</Label>
                        <Textarea
                            id="description"
                            value={formData.description}
                            onChange={(e) =>
                                setFormData({ ...formData, description: e.target.value })
                            }
                            placeholder="Enter description..."
                            rows={4}
                            className="resize-none"
                            disabled={isLoading}
                        />
                    </div>

                    {/* Urgency Date */}
                    <div className="space-y-2">
                        <Label>Urgency Date</Label>
                        <Input
                            id="urgency"
                            type="date"
                            min={new Date().toISOString().split('T')[0]} // Prevent past dates
                            value={formData.needed_at}
                            onChange={(e) =>
                                setFormData({ ...formData, needed_at: e.target.value })
                            }
                            disabled={isLoading}
                        />
                        <p className="text-xs text-muted-foreground">
                            Set a date when this request becomes urgent (optional)
                        </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
                        <Button
                            type="button"
                            variant="outline"
                            size="lg"
                            onClick={() => onOpenChange(false)}
                            disabled={isLoading}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            size="lg"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Updating...
                                </>
                            ) : (
                                "Update Request"
                            )}
                        </Button>
                    </div>
                </form>
            </SheetContent>
        </Sheet>
    );
}