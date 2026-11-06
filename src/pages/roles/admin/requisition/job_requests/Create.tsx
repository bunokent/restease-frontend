import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import JobRequestForm from "@/components/requisition/Job/JobRequestForm";
import { CREMATION_JOB_TYPE } from "@/components/requisition/Job/jobTypes";
import { useGoBack } from "@/hooks/useGoBack";
import type { JobRequest } from "@/types/requisition.type";

/**
 * Admin-side job request creation — the same form employees use. Linked from
 * the job request queue and from the Cremation Records page (which preselects
 * the Cremation job type via `?job_type=Cremation`).
 */
export default function AdminJobRequestCreate() {
    const navigate = useNavigate();
    const back = useGoBack();
    const [searchParams] = useSearchParams();

    const defaultJobType = searchParams.get("job_type") ?? undefined;

    function handleSuccess(created?: JobRequest) {
        if (!created?.id) {
            navigate("/admin/job-requests");
            return;
        }

        // Cremation requests open in the cremation workspace; everything else
        // opens in the standard job request workspace.
        navigate(
            created.job_type === CREMATION_JOB_TYPE
                ? `/admin/cremation-records/${created.id}`
                : `/admin/job-requests/${created.id}`
        );
    }

    return (
        <div className="mx-auto w-full max-w-2xl px-4 py-8">
            <Button
                variant="outline"
                className="mb-4 w-fit cursor-pointer gap-2"
                onClick={back}
            >
                <ArrowLeftIcon className="h-4 w-4" />
                Return
            </Button>

            <JobRequestForm
                variant="page"
                defaultJobType={defaultJobType}
                includeFulfillment
                onSuccess={handleSuccess}
            />
        </div>
    );
}
