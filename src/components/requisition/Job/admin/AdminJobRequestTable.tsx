import {
    Eye,
    Inbox,
    RefreshCw,
    Search,
    ClipboardList,
    Plus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import PaginationFooter from "@/components/requisition/PaginationFooter";

import type { JobRequest, JobRequestPagination } from "@/types/requisition.type";

import { employeeName, jobStatusStyle, roleLabel, shortDate } from "./constants";

interface Props {
    requests: JobRequest[];
    loading: boolean;
    status: string;
    search: string;
    onSearchChange: (value: string) => void;
    onRefresh: () => void;
    meta: JobRequestPagination | null;
    onPageChange: (page: number) => void;
    onCreate: () => void;
}

/**
 * Presentational desktop table for the admin job-request queue. Filtering and
 * pagination are owned by {@link AdminJobRequestsPanel}; clicking a row opens
 * the full-page workspace at `/admin/job-requests/:id`.
 */
export default function AdminJobRequestTable({
    requests,
    loading,
    status,
    search,
    onSearchChange,
    onRefresh,
    meta,
    onPageChange,
    onCreate,
}: Props) {
    const navigate = useNavigate();
    const showFooter = !loading && meta !== null && meta.total > 0;

    return (
        <Card className="overflow-hidden">
            <CardHeader className="flex flex-col gap-4 border-b md:flex-row md:items-center md:justify-between">
                <CardTitle className="text-base">Job requests</CardTitle>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative sm:w-64">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            className="h-9 pl-9"
                            placeholder="Search employee, job type, role..."
                            value={search}
                            onChange={(e) => onSearchChange(e.target.value)}
                        />
                    </div>

                    <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9"
                        onClick={onRefresh}
                        disabled={loading}
                        aria-label="Refresh"
                    >
                        <RefreshCw
                            className={loading ? "animate-spin" : undefined}
                        />
                    </Button>

                    <Button className="h-9" onClick={onCreate}>
                        <Plus className="mr-1 h-4 w-4" />
                        Create Job Request
                    </Button>
                </div>
            </CardHeader>

            <CardContent className="p-0">
                {loading ? (
                    <div className="space-y-2 p-4">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <Skeleton key={index} className="h-12 w-full" />
                        ))}
                    </div>
                ) : requests.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
                            <Inbox className="h-5 w-5 text-muted-foreground" />
                        </span>
                        <p className="text-sm font-medium">
                            No requests to process
                        </p>
                        <p className="text-xs text-muted-foreground">
                            {status === "all" && !search
                                ? "New submissions will appear here."
                                : "Try adjusting your filters."}
                        </p>
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/40 hover:bg-muted/40">
                                <TableHead className="w-[120px]">
                                    Request #
                                </TableHead>
                                <TableHead>Employee</TableHead>
                                <TableHead>Job type</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead>Fulfillment</TableHead>
                                <TableHead>Needed by</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                    Action
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {requests.map((request) => {
                                const status_ = jobStatusStyle(request.status);

                                return (
                                    <TableRow
                                        key={request.id}
                                        className="cursor-pointer"
                                        onClick={() =>
                                            navigate(`/admin/job-requests/${request.id}`)
                                        }
                                    >
                                        <TableCell className="font-mono text-xs text-muted-foreground">
                                            #{request.id.slice(0, 8)}
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {employeeName(request.employee)}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {request.job_type || "—"}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {roleLabel(request.emp_role)}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {request.job_fulfillment
                                                ?.fulfillment_number ? (
                                                <span className="font-mono text-xs">
                                                    {
                                                        request.job_fulfillment
                                                            .fulfillment_number
                                                    }
                                                </span>
                                            ) : request.job_fulfillment?.id ? (
                                                <span className="font-mono text-xs">
                                                    #
                                                    {request.job_fulfillment.id}
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-xs">
                                                    <ClipboardList className="h-3.5 w-3.5" />
                                                    —
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {shortDate(request.needed_at)}
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant="outline"
                                                className={status_.className}
                                            >
                                                {status_.label}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    navigate(
                                                        `/admin/job-requests/${request.id}`
                                                    );
                                                }}
                                            >
                                                <Eye className="mr-1 h-3.5 w-3.5" />
                                                Review
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                )}
            </CardContent>

            {showFooter && meta && (
                <PaginationFooter
                    currentPage={meta.current_page}
                    lastPage={meta.last_page}
                    from={meta.from}
                    to={meta.to}
                    total={meta.total}
                    onPageChange={onPageChange}
                    itemLabel={meta.total === 1 ? "request" : "requests"}
                />
            )}
        </Card>
    );
}
