import { useState, useEffect } from "react";
import { CalendarIcon, Loader2 } from "lucide-react";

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

export default function JobRequestForm() {
    const { user } = useAuth();
    
    const [loading, setLoading] = useState(false);
    const [jobTypes, setJobTypes] = useState<JobType[]>([]);
    const [loadingTypes, setLoadingTypes] = useState(true);
    const [errors, setErrors] = useState<Record<string, string[]> | null>(null);

    const [form, setForm] = useState({
        job_type_id: "",
        urgency: "",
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
            // Prepare the request data
            const requestData: CreateJobRequest = {
                user_id: user!.id,
                job_type_id: parseInt(form.job_type_id),
                emp_role: user!.active_role,
                description: form.description,
            };

            // Add urgency if provided
            if (form.urgency) {
                requestData.urgency = form.urgency;
            }

            const response = await createJobRequest(requestData);
            
            toast.success(response.message || "Job request created successfully!");
            
            // Reset form
            setForm({
                job_type_id: "",
                urgency: "",
                description: "",
            });

        } catch (error) {
            const axiosError = error as AxiosError;
            
            if (axiosError.status === 422) {
                const responseData = axiosError.response?.data as { 
                    errors?: Record<string, string[]> 
                };
                
                if (responseData?.errors) {
                    console.log('Validation errors:', responseData.errors);
                    setErrors(responseData.errors);
                    
                    // Show first error as toast
                    const firstError = Object.values(responseData.errors)[0]?.[0];
                    if (firstError) {
                        toast.error(firstError);
                    }
                } else {
                    const errorMessage = (axiosError.response?.data as { message?: string })?.message || 'Validation failed';
                    toast.error(errorMessage);
                }
            } else {
                const errorMessage = (axiosError.response?.data as { message?: string })?.message || 'An error occurred';
                toast.error(errorMessage);
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="mx-auto max-w-md p-4 pb-24">
            <div className="mb-6">
                <h1 className="text-2xl font-bold">Job Request</h1>
                <p className="text-sm text-muted-foreground">
                    Submit a maintenance or service request.
                </p>
            </div>

            <form onSubmit={handleSubmit}>
                <Card>
                    <CardContent className="space-y-5 pt-6">
                        {/* Job Type */}
                        <div className="space-y-2">
                            <Label>Job Type *</Label>
                            <Select
                                value={form.job_type_id}
                                onValueChange={(value) => updateField("job_type_id", value ? value : "")}
                                disabled={loadingTypes || loading}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue>
                                        {loadingTypes ? "Loading..." : 
                                         jobTypes.find(type => String(type.id) === form.job_type_id)?.name || 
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
                                            {loadingTypes ? "Loading..." : "No job types available"}
                                        </SelectItem>
                                    )}
                                </SelectContent>
                            </Select>
                            {errors?.['job_type_id'] && (
                                <p className="text-sm text-destructive">
                                    {errors['job_type_id'][0]}
                                </p>
                            )}
                        </div>

                        {/* Urgency Date */}
                        <div className="space-y-2">
                            <Label>Urgency Date</Label>
                            <div className="relative">
                                <CalendarIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="date"
                                    min={new Date().toISOString().split('T')[0]}
                                    className="pl-10"
                                    value={form.urgency}
                                    onChange={(e) => updateField("urgency", e.target.value)}
                                    disabled={loading}
                                />
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Set a date when this request becomes urgent (optional)
                            </p>
                            {errors?.['urgency'] && (
                                <p className="text-sm text-destructive">
                                    {errors['urgency'][0]}
                                </p>
                            )}
                        </div>

                        {/* Description */}
                        <div className="space-y-2">
                            <Label>Description *</Label>
                            <Textarea
                                rows={5}
                                placeholder="Describe the work that needs to be done..."
                                value={form.description}
                                onChange={(e) => updateField("description", e.target.value)}
                                disabled={loading}
                            />
                            {errors?.['description'] && (
                                <p className="text-sm text-destructive">
                                    {errors['description'][0]}
                                </p>
                            )}
                        </div>

                        {/* Display all backend errors */}
                        {errors && Object.keys(errors).length > 0 && (
                            <div className="rounded-md bg-destructive/10 p-4">
                                <div className="text-sm font-medium text-destructive">Please fix the following errors:</div>
                                <ul className="mt-2 list-disc list-inside text-sm text-destructive">
                                    {Object.entries(errors).map(([field, messages]) => (
                                        <li key={field}>
                                            {field}: {messages.join(', ')}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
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
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Submit Job Request
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}