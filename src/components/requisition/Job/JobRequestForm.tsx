import { useState } from "react";
import { AlertCircle, CalendarIcon, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
    CREMATION_JOB_TYPE,
    JOB_TYPE_OPTIONS,
    OTHER_JOB_TYPE,
} from "./jobTypes";
import CremationCasePicker from "./CremationCasePicker";
import FulfillmentFields from "./admin/FulfillmentFields";
import {
    EMPTY_FULFILLMENT,
    fulfillmentToPayload,
    validateFulfillment,
    type FulfillmentFieldsValue,
} from "./admin/fulfillmentForm";
import { createJobRequest } from "@/services/requisition.service";
import type { CreateJobRequest, JobRequest } from "@/types/requisition.type";
import type { FuneralCase } from "@/types/case.type";

import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type { AxiosError } from "axios";
import { cn } from "@/lib/utils";

interface Props {
    onSuccess?: (created?: JobRequest) => void;
    /** Pre-selects the job type, e.g. "Cremation" from the cremation page. */
    defaultJobType?: string;
    /**
     * "modal" keeps the fixed bottom submit bar used inside request dialogs;
     * "page" renders the submit button inline for full-page usage.
     */
    variant?: "modal" | "page";
    /**
     * Admin-created requests capture the fulfillment record up front; the
     * request then starts as ongoing and is closed with "Mark as Done".
     */
    includeFulfillment?: boolean;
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

/** First server-side error raised for a `fulfillment.*` field. */
function firstFulfillmentError(
    errors: Record<string, string[]> | null
): string | undefined {
    if (!errors) return undefined;

    const key = Object.keys(errors).find((field) =>
        field.startsWith("fulfillment.")
    );

    return key ? errors[key]?.[0] : undefined;
}

export default function JobRequestForm({
    onSuccess,
    defaultJobType = "",
    variant = "modal",
    includeFulfillment = false,
}: Props) {
    const { user } = useAuth();

    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string[]> | null>(null);

    // The case being processed, shown only when the job type is Cremation.
    const [selectedCase, setSelectedCase] = useState<FuneralCase | null>(null);

    // Fulfillment details captured with the request (admin creation only).
    const [fulfillment, setFulfillment] =
        useState<FulfillmentFieldsValue>(EMPTY_FULFILLMENT);

    const getDefaultNeededDate = () => {
        const date = new Date();
        date.setDate(date.getDate() + 7);
        return date.toISOString().split("T")[0];
    };

    const [form, setForm] = useState({
        job_type: defaultJobType,
        custom_job_type: "",
        needed_at: getDefaultNeededDate(),
        description: "",
    });

    const isOtherJobType = form.job_type === OTHER_JOB_TYPE;
    const isCremation = form.job_type === CREMATION_JOB_TYPE;

    // Cremation requests select a case from the case registry, which only the
    // admin role can list, so the option is offered to admins only.
    const jobTypeOptions =
        user?.active_role === "admin"
            ? JOB_TYPE_OPTIONS
            : JOB_TYPE_OPTIONS.filter((type) => type !== CREMATION_JOB_TYPE);

    function updateField(field: keyof typeof form, value: string) {
        // Clear the error for this field when the user edits it
        setErrors((prev) => {
            if (!prev?.[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return Object.keys(next).length ? next : null;
        });

        // Switching away from Cremation detaches the selected case.
        if (field === "job_type" && value !== CREMATION_JOB_TYPE) {
            setSelectedCase(null);
        }

        setForm((prev) => ({
            ...prev,
            [field]: value,
        }));
    }

    function handleCaseChange(funeralCase: FuneralCase | null) {
        setErrors((prev) => {
            if (!prev?.["funeral_case_id"]) return prev;
            const next = { ...prev };
            delete next["funeral_case_id"];
            return Object.keys(next).length ? next : null;
        });
        setSelectedCase(funeralCase);
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (isCremation && !selectedCase) {
            setErrors({
                funeral_case_id: [
                    "Please select the case this cremation request is for.",
                ],
            });
            return;
        }

        if (includeFulfillment) {
            const fulfillmentError = validateFulfillment(fulfillment);
            if (fulfillmentError) {
                setErrors({ fulfillment: [fulfillmentError] });
                return;
            }
        }

        setLoading(true);
        setErrors(null);

        try {
            const jobType = isOtherJobType
                ? form.custom_job_type.trim()
                : form.job_type;

            const requestData: CreateJobRequest = {
                user_id: user!.id,
                job_type: jobType,
                emp_role: user!.active_role,
                description: form.description,
                needed_at: form.needed_at, // always send (default = today)
                ...(isCremation && selectedCase
                    ? { funeral_case_id: selectedCase.id }
                    : {}),
                ...(includeFulfillment
                    ? { fulfillment: fulfillmentToPayload(fulfillment) }
                    : {}),
            };

            const response = await createJobRequest(requestData);

            toast.success(
                response?.message || "Job request created successfully!"
            );

            // Reset form (keep the default job type when one was provided)
            setForm({
                job_type: defaultJobType,
                custom_job_type: "",
                needed_at: getDefaultNeededDate(),
                description: "",
            });
            setSelectedCase(null);
            setFulfillment(EMPTY_FULFILLMENT);
            onSuccess?.(response);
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
                    (axiosError.response?.data as { message?: string })
                        ?.message || "An error occurred";
                toast.error(errorMessage);
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div
            className={cn(
                variant === "modal"
                    ? "mx-auto max-w-md pb-24"
                    : "mx-auto w-full max-w-xl"
            )}
        >
            <div className="mb-6">
                <h1 className="text-2xl font-bold">Job Request</h1>
                <p className="text-sm text-muted-foreground">
                    Submit a maintenance or service request. Choose Cremation
                    to process a funeral case.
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
                            <Label className="text-sm font-medium">
                                Job Type
                                <span className="text-destructive"> *</span>
                            </Label>
                            <Select
                                value={form.job_type}
                                onValueChange={(value) =>
                                    updateField("job_type", value || "")
                                }
                                disabled={loading}
                            >
                                <SelectTrigger
                                    className="h-11 w-full rounded-xl"
                                    aria-invalid={!!errors?.["job_type"]}
                                >
                                    <SelectValue>
                                        {form.job_type || "Select job type"}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent
                                    className="max-h-60 overflow-y-auto"
                                >
                                    {jobTypeOptions.map((type) => (
                                        <SelectItem key={type} value={type}>
                                            {type}
                                        </SelectItem>
                                    ))}
                                    <SelectItem value={OTHER_JOB_TYPE}>
                                        {OTHER_JOB_TYPE}
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            {!isOtherJobType && (
                                <FieldError
                                    message={errors?.["job_type"]?.[0]}
                                />
                            )}
                        </div>

                        {/* Specific job type when "Others" is selected */}
                        {isOtherJobType && (
                            <div className="space-y-2">
                                <Label htmlFor="custom-job-type">
                                    Specify Job Type *
                                </Label>
                                <Input
                                    id="custom-job-type"
                                    type="text"
                                    value={form.custom_job_type}
                                    onChange={(e) =>
                                        updateField(
                                            "custom_job_type",
                                            e.target.value
                                        )
                                    }
                                    disabled={loading}
                                    placeholder="Enter the specific job type"
                                    aria-invalid={!!errors?.["job_type"]}
                                />
                                <FieldError
                                    message={errors?.["job_type"]?.[0]}
                                />
                            </div>
                        )}

                        {/* Case selection — Cremation requests only */}
                        {isCremation && (
                            <CremationCasePicker
                                value={selectedCase}
                                onChange={handleCaseChange}
                                disabled={loading}
                                error={errors?.["funeral_case_id"]?.[0]}
                            />
                        )}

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

                        {/* Fulfillment record — captured with the request */}
                        {includeFulfillment && (
                            <div className="space-y-3 rounded-xl border p-3">
                                <div>
                                    <h2 className="text-sm font-semibold">
                                        Fulfillment record
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        Recorded together with the request using
                                        the description above. The request
                                        starts as ongoing and can be marked as
                                        done once the service is completed.
                                    </p>
                                </div>

                                <FulfillmentFields
                                    value={fulfillment}
                                    onChange={(patch) =>
                                        setFulfillment((prev) => ({
                                            ...prev,
                                            ...patch,
                                        }))
                                    }
                                    disabled={loading}
                                />

                                <FieldError
                                    message={
                                        errors?.["fulfillment"]?.[0] ??
                                        firstFulfillmentError(errors)
                                    }
                                />
                            </div>
                        )}
                    </CardContent>
                </Card>

                {variant === "modal" ? (
                    /* Sticky Submit Button */
                    <div className="fixed right-0 bottom-0 left-0 border-t p-4">
                        <div className="mx-auto max-w-md">
                            <Button
                                type="submit"
                                className="w-full"
                                disabled={loading}
                            >
                                {loading && (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                )}
                                Submit Job Request
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="mt-4 flex justify-end gap-2">
                        <Button
                            type="submit"
                            className="min-w-40"
                            disabled={loading}
                        >
                            {loading && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Submit Job Request
                        </Button>
                    </div>
                )}
            </form>
        </div>
    );
}
