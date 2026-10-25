import {
    type LoaderFunctionArgs,
    useLoaderData,
    useNavigate,
    useNavigationType,
} from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

import { fetchCashAdvanceRequest } from "@/services/requisition.service";
import AdminCashRequestProcessView from "@/components/requisition/cash/admin/AdminCashRequestProcessView";
import type { CashAdvanceRequest } from "@/types/requisition.type";

/**
 * Load a single cash advance for the HR processing page. HR only processes
 * advances, so the kind is fixed rather than read from the URL.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const hrCashRequestProcessLoader = async ({ params }: LoaderFunctionArgs) => {
    const id = params.id ?? "";

    try {
        const request = await fetchCashAdvanceRequest(id);
        return { request: (request ?? null) as CashAdvanceRequest | null };
    } catch (error) {
        console.error("Failed to load cash advance request", error);
        return { request: null as CashAdvanceRequest | null };
    }
};

/**
 * Route shell for HR processing one cash advance. All processing actions
 * (approve, reject, return, record the release, complete) live inside
 * {@link AdminCashRequestProcessView}.
 */
export default function HRCashRequestProcess() {
    const { request } = useLoaderData<{
        request: CashAdvanceRequest | null;
    }>();

    const navigate = useNavigate();
    const navigationType = useNavigationType();

    function goBack() {
        if (navigationType === "POP") {
            navigate("/hr/cash-requests");
            return;
        }

        navigate(-1);
    }

    if (!request) {
        return (
            <div className="container mx-auto max-w-2xl py-16 text-center">
                <h1 className="text-xl font-semibold">
                    Cash advance unavailable
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    This cash advance could not be found or loaded.
                </p>
                <Button
                    className="mt-6 flex w-fit cursor-pointer gap-2 border border-border bg-background p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
                    onClick={goBack}
                >
                    <ArrowLeftIcon className="h-5 w-5" />
                    Return
                </Button>
            </div>
        );
    }

    return (
        <div className="px-4 py-6">
            <Button
                className="mb-2 flex w-fit cursor-pointer gap-2 border border-border bg-background p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
                onClick={goBack}
            >
                <ArrowLeftIcon className="h-5 w-5" />
                Return
            </Button>

            <AdminCashRequestProcessView kind="advance" request={request} />
        </div>
    );
}
