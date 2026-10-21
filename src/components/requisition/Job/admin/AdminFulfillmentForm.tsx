import { useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";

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

import { fetchEmployees } from "@/services/hris.service";
import type { Employee } from "@/types/hris.type";
import type {
    CreateJobFulfillmentPayload,
    JobFulfillment,
    ServiceProviderType,
    UpdateJobFulfillmentPayload,
} from "@/types/requisition.type";

import { cn } from "@/lib/utils";
import { SERVICE_PROVIDER_TYPES } from "./constants";

interface Props {
    /** Existing record when editing; null/undefined when creating. */
    fulfillment?: JobFulfillment | null;
     /** Pre-fill values from the parent job request (create mode only). */
    defaultServiceDescription?: string;
    defaultServiceDate?: string | null;
    loading: boolean;
    onFieldError?: (field: string, message: string) => void;
    onSubmit: (
        payload: CreateJobFulfillmentPayload | UpdateJobFulfillmentPayload
    ) => void;
    onCancel: () => void;
}

/**
 * Shared form for creating or editing a fulfillment record. The admin records
 * the agreed/estimated cost up front and can update the final cost later.
 */
export default function AdminFulfillmentForm({
    fulfillment,
    defaultServiceDescription = "",
    defaultServiceDate = null,
    loading,
    onFieldError,
    onSubmit,
    onCancel,
}: Props) {
    const isEdit = Boolean(fulfillment?.id);

     const [serviceDescription, setServiceDescription] = useState(
        fulfillment?.service_description ?? defaultServiceDescription
    );
    const [providerType, setProviderType] = useState<ServiceProviderType>(
        fulfillment?.provider_type ?? "third-party"
    );
    const [providerEmployeeId, setProviderEmployeeId] = useState(
        fulfillment?.provider_employee_id ?? ""
    );
    const [serviceProvider, setServiceProvider] = useState(
        fulfillment?.service_provider ?? ""
    );
    const [serviceDate, setServiceDate] = useState(
        fulfillment?.service_date ?? defaultServiceDate ?? ""
    );
    // The admin records the final cost directly; quantity/unit price are no
    // longer part of the form.
    const [totalCost, setTotalCost] = useState(
        fulfillment?.total_cost !== undefined && fulfillment?.total_cost !== null
            ? String(fulfillment.total_cost)
            : ""
    );
    const [estimatedCost, setEstimatedCost] = useState(
        fulfillment?.estimated_cost !== undefined &&
            fulfillment?.estimated_cost !== null
            ? String(fulfillment.estimated_cost)
            : ""
    );
    const [remarks, setRemarks] = useState(fulfillment?.remarks ?? "");

    // Cost adjustment reason — required by the backend whenever the cost
    // changes on an existing record.
    const [costAdjustmentReason, setCostAdjustmentReason] = useState("");

    // Internal provider employee search.
    const [employeeSearch, setEmployeeSearch] = useState("");
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [searching, setSearching] = useState(false);

    const originalTotal = fulfillment?.total_cost ?? null;

    const parsedTotal = totalCost.trim() === "" ? null : Number(totalCost);

    const costChanged =
        isEdit &&
        parsedTotal !== null &&
        Number.isFinite(parsedTotal) &&
        (originalTotal === null ||
            Math.abs(parsedTotal - originalTotal) > 0.001);

    // Prefer the loaded search results, but fall back to the record's own
    // provider so an existing selection still renders its name before the
    // employee appears in the list.
    const selectedEmployee =
        employees.find((e) => e.id === providerEmployeeId) ??
        (fulfillment?.provider_employee?.id === providerEmployeeId
            ? fulfillment.provider_employee
            : undefined);

    useEffect(() => {
        if (providerType !== "in-house") return;

        let cancelled = false;
        setSearching(true);

        const timer = setTimeout(async () => {
            try {
                const response = await fetchEmployees({ search: employeeSearch });
                if (cancelled) return;

                // `fetchEmployees` returns the `{ data, message }` envelope, and
                // the employees array sits one level deeper inside the paginator.
                const data = (response?.data?.data ?? []) as Employee[];
                setEmployees(Array.isArray(data) ? data : []);
            } catch {
                if (!cancelled) setEmployees([]);
            } finally {
                if (!cancelled) setSearching(false);
            }
        }, 300);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [providerType, employeeSearch]);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        if (!serviceDescription.trim()) {
            onFieldError?.("service_description", "Service description is required.");
            return;
        }
        if (providerType === "in-house" && !providerEmployeeId) {
            onFieldError?.("provider_employee_id", "Select an in-house employee.");
            return;
        }
        if (providerType === "third-party" && !serviceProvider.trim()) {
            onFieldError?.("service_provider", "Enter the third-party provider name.");
            return;
        }
        if (parsedTotal === null || !Number.isFinite(parsedTotal) || parsedTotal < 0) {
            onFieldError?.("total_cost", "Enter a valid total cost.");
            return;
        }
        if (costChanged && !costAdjustmentReason.trim()) {
            onFieldError?.(
                "cost_adjustment_reason",
                "A reason is required when the final cost changes."
            );
            return;
        }

        const base = {
            service_description: serviceDescription.trim(),
            provider_type: providerType,
            provider_employee_id:
                providerType === "in-house" ? providerEmployeeId : null,
            service_provider:
                providerType === "third-party" ? serviceProvider.trim() : null,
            service_date: serviceDate || null,
            estimated_cost: estimatedCost ? Number(estimatedCost) : null,
            remarks: remarks.trim() || null,
        };

        onSubmit({
            ...base,
            total_cost: parsedTotal,
            ...(isEdit
                ? { cost_adjustment_reason: costAdjustmentReason.trim() || null }
                : {}),
        });
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-2">
                <Label>Service description *</Label>
                <Textarea
                    rows={2}
                    placeholder="What work needs to be done?"
                    value={serviceDescription}
                    onChange={(e) => setServiceDescription(e.target.value)}
                    disabled={loading}
                />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                    <Label>Service provider type *</Label>
                    <Select
                        value={providerType}
                        onValueChange={(value) =>
                            setProviderType(value as ServiceProviderType)
                        }
                        disabled={loading}
                    >
                        <SelectTrigger className="w-full">
                            <SelectValue>
                                {
                                    SERVICE_PROVIDER_TYPES.find(
                                        (o) => o.value === providerType
                                    )?.label
                                }
                            </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                            {SERVICE_PROVIDER_TYPES.map((option) => (
                                <SelectItem
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2">
                    <Label>Service date</Label>
                    <Input
                        type="date"
                        value={serviceDate}
                        onChange={(e) => setServiceDate(e.target.value)}
                        disabled={loading}
                    />
                </div>
            </div>

            {providerType === "in-house" ? (
                <div className="space-y-2">
                    <Label>In-House employee *</Label>
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search employees..."
                            value={employeeSearch}
                            onChange={(e) => setEmployeeSearch(e.target.value)}
                            disabled={loading}
                            className="pl-9"
                        />
                    </div>
                    <Select
                        value={providerEmployeeId}
                        onValueChange={(value) =>
                            setProviderEmployeeId(value ?? "")
                        }
                        disabled={loading || searching}
                    >
                        <SelectTrigger className="w-full">
                            <SelectValue>
                                {selectedEmployee
                                    ? `${selectedEmployee.l_name}, ${selectedEmployee.f_name}`
                                    : searching
                                        ? "Searching..."
                                        : "Select an employee"}
                            </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                            {employees.map((employee) => (
                                <SelectItem key={employee.id} value={employee.id}>
                                    {employee.l_name}, {employee.f_name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            ) : (
                <div className="space-y-2">
                    <Label>External service provider *</Label>
                    <Input
                        placeholder="e.g. ABC Services / J. Dela Cruz"
                        value={serviceProvider}
                        onChange={(e) => setServiceProvider(e.target.value)}
                        disabled={loading}
                    />
                </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                    <Label>Agreed / estimated cost (₱)</Label>
                    <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={estimatedCost}
                        onChange={(e) => setEstimatedCost(e.target.value)}
                        disabled={loading}
                    />
                </div>
                <div className="space-y-2">
                    <Label>Total cost (₱) *</Label>
                    <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={totalCost}
                        onChange={(e) => setTotalCost(e.target.value)}
                        disabled={loading}
                    />
                </div>
            </div>

            {costChanged && (
                <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3">
                    <Label>Reason for cost adjustment *</Label>
                    <Textarea
                        rows={2}
                        placeholder="Explain why the final cost changed..."
                        value={costAdjustmentReason}
                        onChange={(e) => setCostAdjustmentReason(e.target.value)}
                        disabled={loading}
                    />
                </div>
            )}

            <div className="space-y-2">
                <Label>Remarks</Label>
                <Textarea
                    rows={2}
                    placeholder="Optional notes about the fulfillment..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    disabled={loading}
                />
            </div>

            <div className="flex justify-end gap-2 pt-1">
                <button
                    type="button"
                    onClick={onCancel}
                    disabled={loading}
                    className={cn(
                        "inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-medium",
                        "bg-transparent hover:bg-muted"
                    )}
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={loading}
                    className={cn(
                        "inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium",
                        "bg-primary text-primary-foreground hover:bg-primary/90"
                    )}
                >
                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {isEdit ? "Save changes" : "Create record"}
                </button>
            </div>
        </form>
    );
}
