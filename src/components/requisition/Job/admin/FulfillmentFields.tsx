import { useEffect, useState } from "react";
import { Search } from "lucide-react";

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
    JobFulfillment,
    ServiceProviderType,
} from "@/types/requisition.type";

import { money, SERVICE_PROVIDER_TYPES } from "./constants";
import {
    hasCostChanged,
    type FulfillmentFieldsValue,
} from "./fulfillmentForm";

interface Props {
    value: FulfillmentFieldsValue;
    onChange: (patch: Partial<FulfillmentFieldsValue>) => void;
    disabled?: boolean;
    /**
     * Existing record when editing — supplies the provider fallback and the
     * cost baseline used by the cost adjustment block.
     */
    record?: JobFulfillment | null;
    costAdjustmentReason?: string;
    onCostAdjustmentReasonChange?: (value: string) => void;
}

/**
 * Controlled fulfillment record fields (service, provider, schedule, costs,
 * remarks) shared by the standalone fulfillment form and the admin request
 * creation form.
 */
export default function FulfillmentFields({
    value,
    onChange,
    disabled,
    record = null,
    costAdjustmentReason = "",
    onCostAdjustmentReasonChange,
}: Props) {
    // Internal provider employee search.
    const [employeeSearch, setEmployeeSearch] = useState("");
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [searching, setSearching] = useState(false);

    const costChanged = hasCostChanged(record, value);

    const parsedEstimated =
        value.estimated_cost.trim() === ""
            ? null
            : Number(value.estimated_cost);
    const parsedTotal =
        value.total_cost.trim() === "" ? null : Number(value.total_cost);

    // Prefer the loaded search results, but fall back to the record's own
    // provider so an existing selection still renders before it is listed.
    const selectedEmployee =
        employees.find((e) => e.id === value.provider_employee_id) ??
        (record?.provider_employee?.id === value.provider_employee_id
            ? record.provider_employee
            : undefined);

    useEffect(() => {
        if (value.provider_type !== "in-house") return;

        let cancelled = false;

        const timer = setTimeout(async () => {
            if (cancelled) return;
            setSearching(true);

            try {
                const response = await fetchEmployees({
                    search: employeeSearch,
                });
                if (cancelled) return;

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
    }, [value.provider_type, employeeSearch]);

    return (
        <div className="space-y-3">
            <div className="space-y-2">
                <Label>Service description *</Label>
                <Textarea
                    rows={2}
                    placeholder="What work needs to be done?"
                    value={value.service_description}
                    onChange={(e) =>
                        onChange({
                            service_description: e.target.value,
                        })
                    }
                    disabled={disabled}
                />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                    <Label>Service provider type *</Label>
                    <Select
                        value={value.provider_type}
                        onValueChange={(next) =>
                            onChange({
                                provider_type: next as ServiceProviderType,
                            })
                        }
                        disabled={disabled}
                    >
                        <SelectTrigger className="w-full">
                            <SelectValue>
                                {
                                    SERVICE_PROVIDER_TYPES.find(
                                        (option) =>
                                            option.value === value.provider_type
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
                        value={value.service_date}
                        onChange={(e) =>
                            onChange({ service_date: e.target.value })
                        }
                        disabled={disabled}
                    />
                </div>
            </div>

            {value.provider_type === "in-house" ? (
                <div className="space-y-2">
                    <Label>In-House employee *</Label>
                    <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search employees..."
                            value={employeeSearch}
                            onChange={(e) => setEmployeeSearch(e.target.value)}
                            disabled={disabled}
                            className="pl-9"
                        />
                    </div>
                    <Select
                        value={value.provider_employee_id}
                        onValueChange={(next) =>
                            onChange({ provider_employee_id: next ?? "" })
                        }
                        disabled={disabled || searching}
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
                <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label>External service provider *</Label>
                        <Input
                            placeholder="e.g. ABC Services / J. Dela Cruz"
                            value={value.service_provider}
                            onChange={(e) =>
                                onChange({ service_provider: e.target.value })
                            }
                            disabled={disabled}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Provider contact information</Label>
                        <Input
                            placeholder="Contact person / number"
                            value={value.provider_contact}
                            onChange={(e) =>
                                onChange({ provider_contact: e.target.value })
                            }
                            disabled={disabled}
                        />
                    </div>
                </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                    <Label>Agreed / estimated cost (₱)</Label>
                    <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={value.estimated_cost}
                        onChange={(e) =>
                            onChange({ estimated_cost: e.target.value })
                        }
                        disabled={disabled}
                    />
                </div>
                <div className="space-y-2">
                    <Label>Total cost (₱) *</Label>
                    <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={value.total_cost}
                        onChange={(e) =>
                            onChange({ total_cost: e.target.value })
                        }
                        disabled={disabled}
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
                        onChange={(e) =>
                            onCostAdjustmentReasonChange?.(e.target.value)
                        }
                        disabled={disabled}
                    />
                    {parsedEstimated !== null && parsedTotal !== null && (
                        <p className="text-xs text-muted-foreground">
                            Estimated {money(parsedEstimated)} · Final{" "}
                            {money(parsedTotal)}
                        </p>
                    )}
                </div>
            )}

            <div className="space-y-2">
                <Label>Remarks</Label>
                <Textarea
                    rows={2}
                    placeholder="Optional notes about the fulfillment..."
                    value={value.remarks}
                    onChange={(e) => onChange({ remarks: e.target.value })}
                    disabled={disabled}
                />
            </div>
        </div>
    );
}
