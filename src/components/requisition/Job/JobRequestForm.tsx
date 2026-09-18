import { useState, useEffect } from "react";
import { AlertCircle, CalendarIcon, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

import { fetchJobTypes, createJobRequest } from "@/services/requisition.service";
import type { JobType, CreateJobRequest } from "@/types/requisition.type";

import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type { AxiosError } from "axios";

interface Props {
    onSuccess?: () => void;
}

/** Small reusable inline error text — same as ItemRequestForm */
function FieldError({ message }: { message?: string }) {
    if (!message) return null;
    return (
        <p className="text-sm font-medium text-destructive" role="alert">
            {message}
        </p>
    );
}

export default function JobRequestForm({ onSuccess } : Props) {
    const { user } = useAuth();

    const [loading, setLoading] = useState(false);
    const [jobTypes, setJobTypes] = useState<JobType[]>([]);
    const [loadingTypes, setLoadingTypes] = useState(true);
    const [errors, setErrors] = useState<Record<string, string[]> | null>(null);

    const getDefaultNeededDate = () => {
        const date = new Date();
        date.setDate(date.getDate() + 7);
        return date.toISOString().split("T")[0];
    };

    const [form, setForm] = useState({
        job_type_id: "",
        needed_at: getDefaultNeededDate(),
        description: "",
    });

    useEffect(() => {
        loadJobTypes();
    }, []);

    async function loadJobTypes() {
        try {
            setLoadingTypes(true);
            const types = await fetchJobTypes();
            setJobTypes(Array.isArray(types) ? types : []);
        } catch (error) {
            console.error("Failed to load job types:", error);
            setJobTypes([]);
            toast.error("Failed to load job categories. Please refresh.");
        } finally {
            setLoadingTypes(false);
        }
    }

    function updateField(field: keyof typeof form, value: string) {
        // Clear the error for this field when the user edits it
        setErrors((prev) => {
            if (!prev?.[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return Object.keys(next).length ? next : null;
        });

        setForm((prev) => ({
            ...prev,
            [field]: value,
        }));
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        setErrors(null);

        try {
            const requestData: CreateJobRequest = {
                user_id: user!.id,
                job_type_id: form.job_type_id ? parseInt(form.job_type_id, 10) : 0,
                emp_role: user!.active_role,
                description: form.description,
                needed_at: form.needed_at, // always send (default = today)
            };

            const response = await createJobRequest(requestData);

            toast.success(
                response.message || "Job request created successfully!"
            );

            // Reset form (keep today as default urgency)
            setForm({
                job_type_id: "",
                needed_at: "",
                description: "",
            });
            onSuccess?.(); 
        } catch (error) {
            const axiosError = error as AxiosError;

            if (axiosError.status === 422) {
                const responseData = axiosError.response?.data as {
                    errors?: Record<string, string[]>;
                    message?: string;
                };

                const fieldErrors = responseData?.errors;
                const hasFieldErrors =
                    !!fieldErrors && Object.keys(fieldErrors).length > 0;

                if (hasFieldErrors) {
                    setErrors(fieldErrors);
                    // No toast — inline errors are enough
                } else {
                    toast.error(responseData?.message || "Validation failed");
                }
            } else {
                const errorMessage =
                    (axiosError.response?.data as { message?: string })?.message ||
                    "An error occurred";
                toast.error(errorMessage);
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="mx-auto max-w-md pb-24">
            <div className="mb-6">
                <h1 className="text-2xl font-bold">Job Request</h1>
                <p className="text-sm text-muted-foreground">
                    Submit a maintenance or service request.
                </p>
            </div>

            {/* Summary banner when validation failed */}
            {errors && Object.keys(errors).length > 0 && (
                <div className="mb-4 flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>Please fix the errors below before submitting.</span>
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <Card>
                    <CardContent className="space-y-5 pt-2">
                        {/* Job Type */}
                        <div className="space-y-2">
                            <Label>Job Type *</Label>
                            <Select
                                value={form.job_type_id}
                                onValueChange={(value) =>
                                    updateField("job_type_id", value || "")
                                }
                                disabled={loadingTypes || loading}
                            >
                                <SelectTrigger
                                    className="w-full"
                                    aria-invalid={!!errors?.["job_type_id"]}
                                >
                                    <SelectValue>
                                        {loadingTypes
                                            ? "Loading..."
                                            : jobTypes.find(
                                                  (type) =>
                                                      String(type.id) ===
                                                      form.job_type_id
                                              )?.name || "Select job type"}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {jobTypes.length > 0 ? (
                                        jobTypes.map((type) => (
                                            <SelectItem
                                                key={type.id}
                                                value={String(type.id)}
                                            >
                                                {type.name}
                                            </SelectItem>
                                        ))
                                    ) : (
                                        <SelectItem value="no-types" disabled>
                                            {loadingTypes
                                                ? "Loading..."
                                                : "No job types available"}
                                        </SelectItem>
                                    )}
                                </SelectContent>
                            </Select>
                            <FieldError
                                message={errors?.["job_type_id"]?.[0]}
                            />
                        </div>

                        {/* Urgency Date */}
                        <div className="space-y-2">
                            <Label>Needed At</Label>
                            <div className="relative">
                                <CalendarIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="date"
                                    min={new Date().toISOString().split("T")[0]}
                                    className="pl-10"
                                    value={form.needed_at}
                                    onChange={(e) =>
                                        updateField("needed_at", e.target.value)
                                    }
                                    disabled={loading}
                                    aria-invalid={!!errors?.["needed_at"]}
                                />
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Needed date defaults to one week from today.
                            </p>
                            <FieldError message={errors?.["needed_at"]?.[0]} />
                        </div>

                        {/* Description */}
                        <div className="space-y-2">
                            <Label>Description *</Label>
                            <Textarea
                                rows={5}
                                placeholder="Describe the work that needs to be done..."
                                value={form.description}
                                onChange={(e) =>
                                    updateField("description", e.target.value)
                                }
                                disabled={loading}
                                aria-invalid={!!errors?.["description"]}
                            />
                            <FieldError message={errors?.["description"]?.[0]} />
                        </div>
                    </CardContent>
                </Card>

                {/* Sticky Submit Button */}
                <div className="fixed bottom-16 left-0 right-0 border-t bg-background p-4">
                    <div className="mx-auto max-w-md">
                        <Button
                            type="submit"
                            className="w-full"
                            disabled={loading || loadingTypes}
                        >
                            {loading && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Submit Job Request
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}