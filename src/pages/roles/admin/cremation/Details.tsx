import { type LoaderFunctionArgs, useLoaderData } from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useGoBack } from "@/hooks/useGoBack";

import { fetchJobRequest } from "@/services/requisition.service";
import CremationRecordDetailView from "@/components/cremation/CremationRecordDetailView";
import { CREMATION_JOB_TYPE } from "@/components/requisition/Job/jobTypes";
import type { JobRequest } from "@/types/requisition.type";

// eslint-disable-next-line react-refresh/only-export-components
export const cremationRecordLoader = async ({ params }: LoaderFunctionArgs) => {
    const id = params.id ?? "";

    try {
        const response = await fetchJobRequest(id);
        return response ?? null;
    } catch (error) {
        console.error("Failed to load cremation record", error);
        return null;
    }
};

/**
 * Route shell for a single cremation record — a job request with the
 * "Cremation" job type. All processing happens inside
 * {@link CremationRecordDetailView}.
 */
export default function CremationRecordDetails() {
    const data = useLoaderData<JobRequest | null>();
    const back = useGoBack();

    const isCremation = data?.job_type === CREMATION_JOB_TYPE;

    return (
        <div className="p-5">
            <Button
                className="mb-2 flex w-fit cursor-pointer gap-2 border border-border bg-background p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
                onClick={back}
            >
                <ArrowLeftIcon className="h-5 w-5" />
                Return
            </Button>

            <div>
                {data && isCremation ? (
                    <CremationRecordDetailView request={data} />
                ) : (
                    <div className="container mx-auto max-w-2xl py-16 text-center">
                        <h1 className="text-xl font-semibold">
                            Cremation record unavailable
                        </h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            This cremation record could not be found or loaded.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
