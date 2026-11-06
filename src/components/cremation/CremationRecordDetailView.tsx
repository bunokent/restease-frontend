import JobRequestDetailView from "@/components/requisition/Job/admin/JobRequestDetailView";
import type { JobRequest } from "@/types/requisition.type";

import CremationCaseInformation from "./CremationCaseInformation";

interface Props {
    /** The cremation job request behind this record. */
    request: JobRequest;
}

/**
 * Full-page cremation record workspace. Shows the linked case's information
 * above the standard job request processing view, so the whole workflow
 * (approve, fulfillment, proof, verify) is handled in one place.
 */
export default function CremationRecordDetailView({ request }: Props) {
    return (
        <div className="mx-auto w-full max-w-6xl px-4 py-8">
            <CremationCaseInformation request={request} />
            <JobRequestDetailView request={request} embedded />
        </div>
    );
}
