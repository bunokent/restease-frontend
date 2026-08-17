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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import type { JobRequest, JobType } from "@/types/requisition.type";
import { toast } from "sonner";
import { updateJobRequest, fetchJobTypes } from "@/services/requisition.service";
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
    const [jobTypes, setJobTypes] = useState<JobType[]>([]);
    const [loadingTypes, setLoadingTypes] = useState(true);
    const [formData, setFormData] = useState({
        job_type_id: "",
        description: "",
        urgency: "",
        emp_role: "",
    });

    // Load job types when dialog opens
    useEffect(() => {
        if (open) {
            loadJobTypes();
        }
    }, [open]);

    // Set form data when request changes
    useEffect(() => {
        if (request) {
            // Format the urgency date if it exists
            let formattedUrgency = "";
            if (request.urgency) {
                const date = new Date(request.urgency);
                if (!isNaN(date.getTime())) {
                    formattedUrgency = date.toISOString().split('T')[0];
                }
            }

            setFormData({
                job_type_id: request.job_type_id?.toString() || "",
                description: request.description || "",
                urgency: formattedUrgency,
                emp_role: request.emp_role || "",
            });
        }
    }, [request]);

    async function loadJobTypes() {
        try {
            setLoadingTypes(true);
            const types = await fetchJobTypes();
            setJobTypes(Array.isArray(types) ? types : []);
        } catch (error) {
            console.error("Failed to load job types:", error);
            setJobTypes([]);
            toast.error("Failed to load job categories.");
        } finally {
            setLoadingTypes(false);
        }
    }

    if (!request) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const updateData = {
                job_type_id: parseInt(formData.job_type_id),
                description: formData.description,
                urgency: formData.urgency || null,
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
                    {/* Job Type Dropdown */}
                    <div className="space-y-2">
                        <Label>Job Type *</Label>
                        <Select
                            value={formData.job_type_id}
                            onValueChange={(value) =>
                                setFormData({ ...formData, job_type_id: value ? value : "" })
                            }
                            disabled={loadingTypes || isLoading}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue>
                                    {loadingTypes ? "Loading..." : 
                                    jobTypes.find(type => String(type.id) === formData.job_type_id)?.name || 
                                    "Select job type"}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {jobTypes.length > 0 ? (
                                    jobTypes.map((type) => (
                                        <SelectItem key={type.id} value={String(type.id)}>
                                            {type.name}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <SelectItem value="no-types" disabled>
                                        {loadingTypes ? "Loading..." : "No categories available"}
                                    </SelectItem>
                                )}
                            </SelectContent>
                        </Select>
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
                            value={formData.urgency}
                            onChange={(e) =>
                                setFormData({ ...formData, urgency: e.target.value })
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
                            disabled={isLoading || loadingTypes}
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