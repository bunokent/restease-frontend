import type {
    JobFulfillment,
    ServiceProviderType,
} from "@/types/requisition.type";

/**
 * Raw (string) state of the fulfillment fields, shared by the forms.
 *
 * There is a single description — the job request's — and a single cost: the
 * total cost, which also serves as the agreed cost. The backend keeps the
 * fulfillment's `service_description` and `estimated_cost` columns in sync
 * with those, so the forms never collect them.
 */
export interface FulfillmentFieldsValue {
    provider_type: ServiceProviderType;
    provider_employee_id: string;
    service_provider: string;
    provider_contact: string;
    service_date: string;
    total_cost: string;
    remarks: string;
}

export const EMPTY_FULFILLMENT: FulfillmentFieldsValue = {
    provider_type: "third-party",
    provider_employee_id: "",
    service_provider: "",
    provider_contact: "",
    service_date: "",
    total_cost: "",
    remarks: "",
};

/** Hydrate the fields from an existing fulfillment record (edit mode). */
export function fulfillmentFromRecord(
    record: JobFulfillment
): FulfillmentFieldsValue {
    return {
        provider_type: record.provider_type ?? "third-party",
        provider_employee_id: record.provider_employee_id ?? "",
        service_provider: record.service_provider ?? "",
        provider_contact: record.provider_contact ?? "",
        service_date: record.service_date ?? "",
        total_cost:
            record.total_cost !== undefined && record.total_cost !== null
                ? String(record.total_cost)
                : "",
        remarks: record.remarks ?? "",
    };
}

/** True when the final cost differs from the stored record's cost. */
export function hasCostChanged(
    record: JobFulfillment | null | undefined,
    value: FulfillmentFieldsValue
): boolean {
    if (!record?.id) return false;

    const originalTotal = record.total_cost ?? null;
    const parsedTotal =
        value.total_cost.trim() === "" ? null : Number(value.total_cost);

    return (
        parsedTotal !== null &&
        Number.isFinite(parsedTotal) &&
        (originalTotal === null ||
            Math.abs(parsedTotal - originalTotal) > 0.001)
    );
}

/** First client-side validation error, or null when the fields are valid. */
export function validateFulfillment(
    value: FulfillmentFieldsValue
): string | null {
    if (value.provider_type === "in-house" && !value.provider_employee_id) {
        return "Select an in-house employee.";
    }
    if (
        value.provider_type === "third-party" &&
        !value.service_provider.trim()
    ) {
        return "Enter the third-party provider name.";
    }
    const total = Number(value.total_cost);
    if (value.total_cost.trim() === "" || !Number.isFinite(total) || total < 0) {
        return "Enter a valid agreed cost.";
    }

    return null;
}

/** Build the API payload for a fulfillment record. */
export function fulfillmentToPayload(value: FulfillmentFieldsValue) {
    return {
        provider_type: value.provider_type,
        provider_employee_id:
            value.provider_type === "in-house"
                ? value.provider_employee_id
                : null,
        service_provider:
            value.provider_type === "third-party"
                ? value.service_provider.trim()
                : null,
        provider_contact:
            value.provider_type === "third-party"
                ? value.provider_contact.trim() || null
                : null,
        service_date: value.service_date || null,
        total_cost: Number(value.total_cost),
        remarks: value.remarks.trim() || null,
    };
}
