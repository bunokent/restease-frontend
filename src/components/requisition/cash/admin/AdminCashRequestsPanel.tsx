import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Banknote,
    CheckCircle2,
    Clock,
    ReceiptText,
    Wallet,
} from "lucide-react";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RequestProcessingHeader from "@/components/requisition/RequestProcessingHeader";
import StatusTabs from "@/components/requisition/StatusTabs";

import {
    fetchAdminCashAdvanceRequests,
    fetchAdminCashDisbursementRequests,
    fetchAdminCashReimbursementRequests,
} from "@/services/requisition.service";
import type {
    CashRequest,
    CashRequestKind,
    CashRequestPagination,
} from "@/types/requisition.type";

import { toast } from "sonner";

import AdminCashRequestTable from "./AdminCashRequestTable";
import {
    awaitingStatusForKind,
    releaseStatusLabel,
} from "../constants";

const PAGE_SIZE = 10;

interface Props {
    /** Kinds this workspace may process. Defaults to every cash request kind. */
    allowedKinds?: CashRequestKind[];
    /** Processing page prefix, e.g. `/admin/cash-requests` or `/hr/cash-requests`. */
    basePath?: string;
}

const KIND_TABS: Record<
    CashRequestKind,
    { label: string; icon: typeof Wallet }
> = {
    disbursement: { label: "Disbursements", icon: Wallet },
    reimbursement: { label: "Reimbursements", icon: ReceiptText },
    advance: { label: "Cash Advances", icon: Banknote },
};

/**
 * Processing workspace for cash requests. Disbursement, reimbursement and
 * advance queues live on one page, switched with tabs, each with status tabs
 * and a paginated desktop table. Picking a request opens the dedicated
 * processing page.
 *
 * Admin sees every kind; HR is restricted to cash advances.
 */
export default function AdminCashRequestsPanel({
    allowedKinds = ["disbursement", "reimbursement", "advance"],
    basePath = "/admin/cash-requests",
}: Props) {
    const [selectedKind, setSelectedKind] = useState<CashRequestKind>(
        allowedKinds[0]
    );
    const [status, setStatus] = useState("all");
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);

    const [requests, setRequests] = useState<CashRequest[]>([]);
    const [meta, setMeta] = useState<CashRequestPagination<CashRequest> | null>(
        null
    );
    const [loading, setLoading] = useState(true);

    const navigate = useNavigate();

    // Derive the active tab from state so a workspace restricted to a subset
    // of kinds (HR -> advances only) never shows an invalid selection.
    const kind: CashRequestKind = allowedKinds.includes(selectedKind)
        ? selectedKind
        : allowedKinds[0];

    const awaitingStatus = awaitingStatusForKind(kind);
    const awaitingLabel =
        kind === "disbursement"
            ? "Awaiting Disbursement"
            : kind === "advance"
              ? "Awaiting Release"
              : "Awaiting Payment";
    const completedLabel = releaseStatusLabel(kind);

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
                    : kind === "advance"
                      ? await fetchAdminCashAdvanceRequests(params)
                      : await fetchAdminCashReimbursementRequests(params);

            setRequests(data.data);
            setMeta(data);
        } catch (error) {
            console.error(error);
            toast.error("Failed to load cash requests.");
        } finally {
            setLoading(false);
        }
    }

    /** Open the dedicated processing page of a request. */
    function openRequest(request: CashRequest) {
        navigate(`${basePath}/${kind}/${request.id}`);
    }

    function changeKind(next: CashRequestKind) {
        if (next === kind) return;
        setSelectedKind(next);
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
                kicker="Manage Cash Requests"
                title="Cash Requests"
                description="Review, approve, reject, and release employee cash disbursement, reimbursement and advance requests."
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
                        value: String(
                            stats?.[
                                awaitingStatus as keyof typeof stats
                            ] ?? 0
                        ),
                        icon: CheckCircle2,
                        valueClassName: "text-blue-600 dark:text-blue-500",
                        dot: "bg-blue-500",
                    },
                    {
                        label: completedLabel,
                        value: String(stats?.completed ?? 0),
                        icon:
                            kind === "disbursement"
                                ? Wallet
                                : kind === "advance"
                                  ? Banknote
                                  : ReceiptText,
                        valueClassName: "text-green-600 dark:text-green-500",
                        dot: "bg-green-500",
                    },
                ]}
            />

            {allowedKinds.length > 1 && (
                <Tabs
                    value={kind}
                    onValueChange={(value) =>
                        changeKind(value as CashRequestKind)
                    }
                >
                    <TabsList
                        className="grid w-full max-w-md"
                        style={{
                            gridTemplateColumns: `repeat(${allowedKinds.length}, minmax(0, 1fr))`,
                        }}
                    >
                        {allowedKinds.map((allowedKind) => {
                            const { label, icon: Icon } =
                                KIND_TABS[allowedKind];
                            return (
                                <TabsTrigger
                                    key={allowedKind}
                                    value={allowedKind}
                                    className="flex items-center gap-1.5"
                                >
                                    <Icon className="h-4 w-4" />
                                    {label}
                                </TabsTrigger>
                            );
                        })}
                    </TabsList>
                </Tabs>
            )}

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
                    onReview={openRequest}
                    meta={meta}
                    onPageChange={setPage}
                />
            </div>
        </div>
    );
}
