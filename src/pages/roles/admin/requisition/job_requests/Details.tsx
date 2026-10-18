import { type LoaderFunctionArgs, useLoaderData } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { ArrowLeftIcon } from "lucide-react";
import { useGoBack } from "@/hooks/useGoBack";

import { fetchJobRequest } from "@/services/requisition.service";
import JobRequestDetailView from "@/components/requisition/Job/admin/JobRequestDetailView";
import type { JobRequest } from "@/types/requisition.type";

// eslint-disable-next-line react-refresh/only-export-components
export const jobRequestLoader = async ({ params }: LoaderFunctionArgs) => {
    const id = params.id ?? "";

    try {
        const response = await fetchJobRequest(id);
        return response ?? null;
    } catch (error) {
        console.error("Failed to load job request", error);
        return null;
    }
};

/**
 * Route shell for a single job request. All processing (approve, disapprove,
 * fulfillment, verification) happens inside {@link JobRequestDetailView}.
 */
export default function JobRequestDetails() {
    const data = useLoaderData<JobRequest | null>();
    const back = useGoBack();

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
                {data ? (
                    <JobRequestDetailView request={data} />
                ) : (
                    <div className="container mx-auto max-w-2xl py-16 text-center">
                        <h1 className="text-xl font-semibold">
                            Job request unavailable
                        </h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            This job request could not be found or loaded.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
