import { useEffect, useMemo, useState } from "react";
import {
    CheckCircle2,
    Clock,
    Flame,
    PackageCheck,
    ShieldCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import RequestProcessingHeader from "@/components/requisition/RequestProcessingHeader";
import StatusTabs from "@/components/requisition/StatusTabs";
import { CREMATION_JOB_TYPE } from "@/components/requisition/Job/jobTypes";

import { fetchJobRequests } from "@/services/requisition.service";
import type {
    JobRequest,
    JobRequestPagination,
} from "@/types/requisition.type";

import CremationRecordTable from "./CremationRecordTable";

const PAGE_SIZE = 10;

/**
 * Admin workspace for cremation records. A cremation record is a job request
 * with the "Cremation" job type linked to a funeral case; processing happens
 * through the standard job request workflow (fulfillment, proof, verify).
 */
export default function CremationRecordsPanel() {
    const navigate = useNavigate();

    const [status, setStatus] = useState("all");
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [page, setPage] = useState(1);

    const [requests, setRequests] = useState<JobRequest[]>([]);
    const [meta, setMeta] = useState<JobRequestPagination | null>(null);
    const [loading, setLoading] = useState(true);

    const statusTabs = useMemo(
        () => [
            { value: "all", label: "All" },
            { value: "pending", label: "Pending" },
            { value: "approved", label: "Approved" },
            { value: "in_progress", label: "In Progress" },
            { value: "pending_verification", label: "For Verification" },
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
    }, [status, query, dateFrom, dateTo, page]);

    async function load() {
        setLoading(true);
        try {
            const data = await fetchJobRequests({
                job_type: CREMATION_JOB_TYPE,
                status,
                search: query || undefined,
                date_from: dateFrom || undefined,
                date_to: dateTo || undefined,
                page,
                per_page: PAGE_SIZE,
            });

            setRequests(data.data);
            setMeta(data);
        } catch (error) {
            console.error(error);
            toast.error("Failed to load cremation records.");
        } finally {
            setLoading(false);
        }
    }

    function changeStatus(next: string) {
        setStatus(next);
        setPage(1);
    }

    function clearFilters() {
        setSearch("");
        setQuery("");
        setDateFrom("");
        setDateTo("");
        setStatus("all");
        setPage(1);
    }

    const stats = meta?.stats;

    return (
        <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8">
            <RequestProcessingHeader
                badge="Cremation Records"
                kicker="Manage Cremation Services"
                title="Cremation Records"
                description="Cremation job requests raised for funeral cases, processed through the standard job request workflow."
                icon={Flame}
                pendingCount={stats?.pending ?? 0}
                pendingLabel="awaiting action"
                stats={[
                    {
                        label: "Total",
                        value: String(stats?.total ?? 0),
                        icon: Flame,
                        valueClassName: "text-foreground",
                    },
                    {
                        label: "Pending",
                        value: String(stats?.pending ?? 0),
                        icon: Clock,
                        valueClassName:
                            "text-orange-600 dark:text-orange-500",
                        dot: "bg-orange-500",
                    },
                    {
                        label: "In Progress",
                        value: String(stats?.in_progress ?? 0),
                        icon: Clock,
                        valueClassName: "text-blue-600 dark:text-blue-500",
                        dot: "bg-blue-500",
                    },
                    {
                        label: "For Verification",
                        value: String(stats?.pending_verification ?? 0),
                        icon: ShieldCheck,
                        valueClassName:
                            "text-amber-600 dark:text-amber-500",
                        dot: "bg-amber-500",
                    },
                    {
                        label: "Completed",
                        value: String(stats?.completed ?? 0),
                        icon: PackageCheck,
                        valueClassName:
                            "text-green-600 dark:text-green-500",
                        dot: "bg-green-500",
                    },
                    {
                        label: "Cancelled",
                        value: String(stats?.cancelled ?? 0),
                        icon: CheckCircle2,
                        valueClassName: "text-muted-foreground",
                        dot: "bg-gray-400",
                    },
                ]}
            />

            <div className="space-y-4">
                <StatusTabs
                    tabs={statusTabs}
                    value={status}
                    onValueChange={changeStatus}
                />

                <CremationRecordTable
                    requests={requests}
                    loading={loading}
                    status={status}
                    search={search}
                    onSearchChange={setSearch}
                    dateFrom={dateFrom}
                    dateTo={dateTo}
                    onDateFromChange={(value) => {
                        setDateFrom(value);
                        setPage(1);
                    }}
                    onDateToChange={(value) => {
                        setDateTo(value);
                        setPage(1);
                    }}
                    onClearFilters={clearFilters}
                    onRefresh={load}
                    meta={meta}
                    onPageChange={setPage}
                    onCreate={() =>
                        navigate(
                            `/admin/job-requests/new?job_type=${CREMATION_JOB_TYPE}`
                        )
                    }
                />
            </div>
        </div>
    );
}
