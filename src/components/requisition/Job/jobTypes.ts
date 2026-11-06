/**
 * Predefined job types offered in the job request create/update forms.
 * The employee picks one of these, or chooses {@link OTHER_JOB_TYPE} and
 * types a specific job type instead.
 */
export const JOB_TYPE_OPTIONS = [
    "IT Support",
    "Facilities Maintenance",
    "Office Supplies",
    "Equipment Request",
    "Software Installation",
    "Security Access",
    "Cremation",
] as const;

/** Sentinel dropdown option that reveals the free-text job type input. */
export const OTHER_JOB_TYPE = "Others";

/**
 * The job type that turns a request into a cremation record: picking it links
 * the request to a funeral case and follows the cremation workflow.
 */
export const CREMATION_JOB_TYPE = "Cremation";

/** True when the stored job type matches one of the predefined options. */
export function isPredefinedJobType(value: string): boolean {
    return (JOB_TYPE_OPTIONS as readonly string[]).includes(value);
}
