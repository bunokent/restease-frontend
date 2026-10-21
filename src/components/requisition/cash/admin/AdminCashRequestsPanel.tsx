import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, ReceiptText, Wallet } from "lucide-react";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RequestProcessingHeader from "@/components/requisition/RequestProcessingHeader";
import StatusTabs from "@/components/requisition/StatusTabs";

import {
    fetchAdminCashDisbursementRequests,
    fetchAdminCashReimbursementRequests,
} from "@/services/requisition.service";
import type {
    CashDisbursementRequest,
    CashRequest,
    CashRequestKind,
    CashRequestPagination,
    CashReimbursementRequest,
} from "@/types/requisition.type";

import { toast } from "sonner";

import AdminCashRequestReviewDialog from "./AdminCashRequestReviewDialog";
import AdminCashRequestTable from "./AdminCashRequestTable";

const PAGE_SIZE = 10;

/**
 * Admin-only processing workspace. Disbursement and reimbursement queues live
 * on one page, switched with tabs, each with status tabs, a paginated desktop
 * table, and an inline review dialog.
 */
export default function AdminCashRequestsPanel() {
    const [kind, setKind] = useState<CashRequestKind>("disbursement");
    const [status, setStatus] = useState("all");
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);

    const [requests, setRequests] = useState<CashRequest[]>([]);
    const [meta, setMeta] = useState<CashRequestPagination<CashRequest> | null>(
        null
    );
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<CashRequest | null>(null);

    const isDisbursement = kind === "disbursement";
    const awaitingStatus = isDisbursement
        ? "awaiting_disbursement"
        : "awaiting_payment";
    const awaitingLabel = isDisbursement
        ? "Awaiting Disbursement"
        : "Awaiting Payment";
    const completedLabel = isDisbursement ? "Disbursed" : "Paid";

    const statusTabs = useMemo(
        () => [
            { value: "all", label: "All" },
            { value: "pending", label: "Pending" },
            { value: awaitingStatus, label: awaitingLabel },
            { value: "form_generated", label: "Form Generated" },
            { value: "awaiting_signed_form", label: "Awaiting Signed Form" },
            { value: "completed", label: completedLabel },
            { value: "returned", label: "Returned" },
            { value: "rejected", label: "Rejected" },
            { value: "cancelled", label: "Cancelled" },
        ],
        [awaitingStatus, awaitingLabel, completedLabel]
    );

    // Debounce the search box so we don't refetch on every keystroke.
    useEffect(() => {
        const timer = setTimeout(() => {
            setQuery(search.trim());
            setPage(1);
        }, 350);
        return () => clearTimeout(timer);
    }, [search]);

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kind, status, query, page]);

    async function load() {
        setLoading(true);
        try {
            const params = {
                status,
                search: query || undefined,
                page,
                per_page: PAGE_SIZE,
            };

            const data =
                kind === "disbursement"
                    ? await fetchAdminCashDisbursementRequests(params)
                    : await fetchAdminCashReimbursementRequests(params);

            setRequests(data.data);
            setMeta(data);

            // Keep the open review dialog in sync so the history trail shows
            // the latest entry of the request being processed.
            setSelected((current) =>
                current
                    ? (data.data.find((request) => request.id === current.id) ??
                      current)
                    : current,
            );
        } catch (error) {
            console.error(error);
            toast.error("Failed to load cash requests.");
        } finally {
            setLoading(false);
        }
    }

    function changeKind(next: CashRequestKind) {
        if (next === kind) return;
        setKind(next);
        setStatus("all");
        setPage(1);
    }

    function changeStatus(next: string) {
        setStatus(next);
        setPage(1);
    }

    const stats = meta?.stats;

    return (
        <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
            <RequestProcessingHeader
                badge="Cash Requests"
                kicker="Manage Reimbursement & Disbursement"
                title="Cash Requests"
                description="Review, approve, reject, and release employee cash disbursement and reimbursement requests."
                icon={Wallet}
                pendingCount={stats?.pending ?? 0}
                pendingLabel="awaiting action"
                stats={[
                    {
                        label: "Total",
                        value: String(stats?.total ?? 0),
                        icon: Wallet,
                        valueClassName: "text-foreground",
                    },
                    {
                        label: "Pending",
                        value: String(stats?.pending ?? 0),
                        icon: Clock,
                        valueClassName: "text-orange-600 dark:text-orange-500",
                        dot: "bg-orange-500",
                    },
                    {
                        label: awaitingLabel,
                        value: String(stats?.[awaitingStatus] ?? 0),
                        icon: CheckCircle2,
                        valueClassName: "text-blue-600 dark:text-blue-500",
                        dot: "bg-blue-500",
                    },
                    {
                        label: completedLabel,
                        value: String(stats?.completed ?? 0),
                        icon: isDisbursement ? Wallet : ReceiptText,
                        valueClassName: "text-green-600 dark:text-green-500",
                        dot: "bg-green-500",
                    },
                ]}
            />

            <Tabs
                value={kind}
                onValueChange={(value) => changeKind(value as CashRequestKind)}
            >
                <TabsList className="grid w-full max-w-md grid-cols-2">
                    <TabsTrigger
                        value="disbursement"
                        className="flex items-center gap-1.5"
                    >
                        <Wallet className="h-4 w-4" />
                        Disbursements
                    </TabsTrigger>
                    <TabsTrigger
                        value="reimbursement"
                        className="flex items-center gap-1.5"
                    >
                        <ReceiptText className="h-4 w-4" />
                        Reimbursements
                    </TabsTrigger>
                </TabsList>
            </Tabs>

            <div className="space-y-4">
                <StatusTabs
                    tabs={statusTabs}
                    value={status}
                    onValueChange={changeStatus}
                />

                <AdminCashRequestTable
                    kind={kind}
                    requests={requests}
                    loading={loading}
                    status={status}
                    search={search}
                    onSearchChange={setSearch}
                    onRefresh={load}
                    onReview={setSelected}
                    meta={meta}
                    onPageChange={setPage}
                />
            </div>

            {selected && kind === "disbursement" && (
                <AdminCashRequestReviewDialog
                    kind="disbursement"
                    request={selected as CashDisbursementRequest}
                    onChanged={load}
                    onOpenChange={(open) => !open && setSelected(null)}
                />
            )}
            {selected && kind === "reimbursement" && (
                <AdminCashRequestReviewDialog
                    kind="reimbursement"
                    request={selected as CashReimbursementRequest}
                    onChanged={load}
                    onOpenChange={(open) => !open && setSelected(null)}
                />
            )}
        </div>
    );
}
