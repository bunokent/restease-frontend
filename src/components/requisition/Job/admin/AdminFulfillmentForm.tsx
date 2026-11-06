import { useState } from "react";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import type {
    CreateJobFulfillmentPayload,
    JobFulfillment,
    UpdateJobFulfillmentPayload,
} from "@/types/requisition.type";

import FulfillmentFields from "./FulfillmentFields";
import {
    EMPTY_FULFILLMENT,
    fulfillmentFromRecord,
    fulfillmentToPayload,
    hasCostChanged,
    validateFulfillment,
    type FulfillmentFieldsValue,
} from "./fulfillmentForm";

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

    const [value, setValue] = useState<FulfillmentFieldsValue>(() =>
        isEdit && fulfillment
            ? fulfillmentFromRecord(fulfillment)
            : {
                  ...EMPTY_FULFILLMENT,
                  service_description: defaultServiceDescription,
                  service_date: defaultServiceDate ?? "",
              }
    );

    // Cost adjustment reason — required by the backend whenever the cost
    // changes on an existing record.
    const [costAdjustmentReason, setCostAdjustmentReason] = useState("");

    const costChanged = hasCostChanged(fulfillment, value);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        const error = validateFulfillment(value);
        if (error) {
            onFieldError?.("fulfillment", error);
            return;
        }
        if (costChanged && !costAdjustmentReason.trim()) {
            onFieldError?.(
                "cost_adjustment_reason",
                "A reason is required when the final cost changes."
            );
            return;
        }

        const payload = fulfillmentToPayload(
            value
        ) as CreateJobFulfillmentPayload;

        onSubmit(
            isEdit
                ? {
                      ...payload,
                      cost_adjustment_reason:
                          costAdjustmentReason.trim() || null,
                  }
                : payload
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-3">
            <FulfillmentFields
                value={value}
                onChange={(patch) =>
                    setValue((prev) => ({ ...prev, ...patch }))
                }
                disabled={loading}
                record={fulfillment ?? null}
                costAdjustmentReason={costAdjustmentReason}
                onCostAdjustmentReasonChange={setCostAdjustmentReason}
            />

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
