import { useEffect, useMemo, useState } from "react";
import { Briefcase, CheckCircle2, Clock, PackageCheck } from "lucide-react";

import RequestProcessingHeader from "@/components/requisition/RequestProcessingHeader";
import StatusTabs from "@/components/requisition/StatusTabs";

import { fetchJobRequests } from "@/services/requisition.service";
import type { JobRequest, JobRequestPagination } from "@/types/requisition.type";

import { toast } from "sonner";

import AdminJobRequestReviewDialog from "./AdminJobRequestReviewDialog";
import AdminJobRequestTable from "./AdminJobRequestTable";

const PAGE_SIZE = 10;

/**
 * Admin-only processing workspace for employee job requests:
 *
 *   pending              -> approve or disapprove (reason required)
 *   approved             -> create the fulfillment record
 *   in_progress          -> the employee is doing the work / correcting proof
 *   pending_verification -> verify & complete, or return for correction
 */
export default function AdminJobRequestsPanel() {
    const [status, setStatus] = useState("all");
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);

    const [requests, setRequests] = useState<JobRequest[]>([]);
    const [meta, setMeta] = useState<JobRequestPagination | null>(null);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<JobRequest | null>(null);

    const statusTabs = useMemo(
        () => [
            { value: "all", label: "All" },
            { value: "pending", label: "Pending" },
            { value: "approved", label: "Approved" },
            { value: "in_progress", label: "In Progress" },
            { value: "pending_verification", label: "Verify" },
            { value: "disapproved", label: "Disapproved" },
            { value: "completed", label: "Completed" },
            { value: "cancelled", label: "Cancelled" },
        ],
        []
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
    }, [status, query, page]);

    async function load() {
        setLoading(true);
        try {
            const data = await fetchJobRequests({
                status,
                search: query || undefined,
                page,
                per_page: PAGE_SIZE,
            });

            setRequests(data.data);
            setMeta(data);
        } catch (error) {
            console.error(error);
            toast.error("Failed to load job requests.");
        } finally {
            setLoading(false);
        }
    }

    function changeStatus(next: string) {
        setStatus(next);
        setPage(1);
    }

    const stats = meta?.stats;

    return (
        <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
            <RequestProcessingHeader
                badge="Job Requests"
                kicker="Manage Employee Requests"
                title="Job Requests"
                description="Review, approve, or disapprove employee job requests, and record fulfillment once the work is done."
                icon={Briefcase}
                pendingCount={stats?.pending ?? 0}
                pendingLabel="awaiting action"
                stats={[
                    {
                        label: "Total",
                        value: String(stats?.total ?? 0),
                        icon: Briefcase,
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
                        label: "Approved",
                        value: String(stats?.approved ?? 0),
                        icon: CheckCircle2,
                        valueClassName: "text-blue-600 dark:text-blue-500",
                        dot: "bg-blue-500",
                    },
                    {
                        label: "In Progress",
                        value: String(stats?.in_progress ?? 0),
                        icon: Clock,
                        valueClassName: "text-sky-600 dark:text-sky-500",
                        dot: "bg-sky-500",
                    },
                    {
                        label: "Verify",
                        value: String(stats?.pending_verification ?? 0),
                        icon: Clock,
                        valueClassName:
                            "text-amber-600 dark:text-amber-500",
                        dot: "bg-amber-500",
                    },
                    {
                        label: "Completed",
                        value: String(stats?.completed ?? 0),
                        icon: PackageCheck,
                        valueClassName: "text-green-600 dark:text-green-500",
                        dot: "bg-green-500",
                    },
                ]}
            />

            <div className="space-y-4">
                <StatusTabs
                    tabs={statusTabs}
                    value={status}
                    onValueChange={changeStatus}
                />

                <AdminJobRequestTable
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

            {selected && (
                <AdminJobRequestReviewDialog
                    request={selected}
                    onChanged={load}
                    onOpenChange={(open) => !open && setSelected(null)}
                />
            )}
        </div>
    );
}
