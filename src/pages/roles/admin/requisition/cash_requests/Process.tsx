import {
    type LoaderFunctionArgs,
    useLoaderData,
    useNavigate,
    useNavigationType,
} from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    fetchCashAdvanceRequest,
    fetchCashDisbursementRequest,
    fetchCashReimbursementRequest,
} from "@/services/requisition.service";
import AdminCashRequestProcessView from "@/components/requisition/cash/admin/AdminCashRequestProcessView";
import type {
    CashAdvanceRequest,
    CashDisbursementRequest,
    CashReimbursementRequest,
    CashRequest,
    CashRequestKind,
} from "@/types/requisition.type";

/**
 * Load a single cash request for the processing page.
 *
 * The kind is part of the URL (`/admin/cash-requests/:kind/:id`) because
 * disbursement and reimbursement are two different resources.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const cashRequestProcessLoader = async ({
    params,
}: LoaderFunctionArgs) => {
    const kind: CashRequestKind =
        params.kind === "reimbursement"
            ? "reimbursement"
            : params.kind === "advance"
              ? "advance"
              : "disbursement";
    const id = params.id ?? "";

    try {
        const request =
            kind === "disbursement"
                ? await fetchCashDisbursementRequest(id)
                : kind === "advance"
                  ? await fetchCashAdvanceRequest(id)
                  : await fetchCashReimbursementRequest(id);

        return { kind, request: (request ?? null) as CashRequest | null };
    } catch (error) {
        console.error("Failed to load cash request", error);

        return { kind, request: null as CashRequest | null };
    }
};

/**
 * Route shell for processing one cash request. All processing actions
 * (approve, reject, return, record the release, complete) live inside
 * {@link AdminCashRequestProcessView}.
 */
export default function CashRequestProcess() {
    const { kind, request } = useLoaderData<{
        kind: CashRequestKind;
        request: CashRequest | null;
    }>();

    const navigate = useNavigate();
    const navigationType = useNavigationType();

    /**
     * Back to the queue the request was opened from. When the page was opened
     * directly (a shared link), fall back to the cash-request queue.
     */
    function goBack() {
        if (navigationType === "POP") {
            navigate("/admin/cash-requests");
            return;
        }

        navigate(-1);
    }

    if (!request) {
        return (
            <div className="container mx-auto max-w-2xl py-16 text-center">
                <h1 className="text-xl font-semibold">
                    Cash request unavailable
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    This cash request could not be found or loaded.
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

            {kind === "disbursement" ? (
                <AdminCashRequestProcessView
                    kind="disbursement"
                    request={request as CashDisbursementRequest}
                />
            ) : kind === "advance" ? (
                <AdminCashRequestProcessView
                    kind="advance"
                    request={request as CashAdvanceRequest}
                />
            ) : (
                <AdminCashRequestProcessView
                    kind="reimbursement"
                    request={request as CashReimbursementRequest}
                />
            )}
        </div>
    );
}
