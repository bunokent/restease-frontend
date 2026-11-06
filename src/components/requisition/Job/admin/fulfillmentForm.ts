import type {
    JobFulfillment,
    ServiceProviderType,
} from "@/types/requisition.type";

/** Raw (string) state of the fulfillment fields, shared by the forms. */
export interface FulfillmentFieldsValue {
    service_description: string;
    provider_type: ServiceProviderType;
    provider_employee_id: string;
    service_provider: string;
    provider_contact: string;
    service_date: string;
    estimated_cost: string;
    total_cost: string;
    remarks: string;
}

export const EMPTY_FULFILLMENT: FulfillmentFieldsValue = {
    service_description: "",
    provider_type: "third-party",
    provider_employee_id: "",
    service_provider: "",
    provider_contact: "",
    service_date: "",
    estimated_cost: "",
    total_cost: "",
    remarks: "",
};

/** Hydrate the fields from an existing fulfillment record (edit mode). */
export function fulfillmentFromRecord(
    record: JobFulfillment
): FulfillmentFieldsValue {
    return {
        service_description: record.service_description ?? "",
        provider_type: record.provider_type ?? "third-party",
        provider_employee_id: record.provider_employee_id ?? "",
        service_provider: record.service_provider ?? "",
        provider_contact: record.provider_contact ?? "",
        service_date: record.service_date ?? "",
        estimated_cost:
            record.estimated_cost !== undefined &&
            record.estimated_cost !== null
                ? String(record.estimated_cost)
                : "",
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
    if (!value.service_description.trim()) {
        return "Service description is required.";
    }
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
        return "Enter a valid total cost.";
    }

    return null;
}

/** Build the API payload for a fulfillment record. */
export function fulfillmentToPayload(value: FulfillmentFieldsValue) {
    return {
        service_description: value.service_description.trim(),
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
        estimated_cost: value.estimated_cost.trim()
            ? Number(value.estimated_cost)
            : null,
        total_cost: Number(value.total_cost),
        remarks: value.remarks.trim() || null,
    };
}
