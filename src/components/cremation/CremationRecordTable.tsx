import {
    CalendarRange,
    Eye,
    Flame,
    Inbox,
    Plus,
    RefreshCw,
    Search,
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
import {
    jobStatusStyle,
    money,
    providerLabel,
    shortDate,
} from "@/components/requisition/Job/admin/constants";

import type { JobRequest, JobRequestPagination } from "@/types/requisition.type";

interface Props {
    requests: JobRequest[];
    loading: boolean;
    status: string;
    search: string;
    onSearchChange: (value: string) => void;
    dateFrom: string;
    dateTo: string;
    onDateFromChange: (value: string) => void;
    onDateToChange: (value: string) => void;
    onClearFilters: () => void;
    onRefresh: () => void;
    meta: JobRequestPagination | null;
    onPageChange: (page: number) => void;
    onCreate: () => void;
}

/** Full name of the client that filed the linked case. */
function clientName(request: JobRequest): string {
    const client = request.funeral_case?.deceased_profile?.client;
    if (!client) return "—";

    return (
        client.full_name?.trim() ||
        [client.f_name, client.l_name].filter(Boolean).join(" ") ||
        "—"
    );
}

/** Full name of the deceased on the linked case. */
function deceasedName(request: JobRequest): string {
    const profile = request.funeral_case?.deceased_profile;
    if (!profile) return "—";

    return (
        [profile.f_name, profile.l_name].filter(Boolean).join(" ").trim() ||
        "—"
    );
}

/**
 * Presentational table for the admin cremation queue. Filtering and pagination
 * are owned by {@link CremationRecordsPanel}; clicking a row opens the record's
 * detail page at `/admin/cremation-records/:id`.
 */
export default function CremationRecordTable({
    requests,
    loading,
    status,
    search,
    onSearchChange,
    dateFrom,
    dateTo,
    onDateFromChange,
    onDateToChange,
    onClearFilters,
    onRefresh,
    meta,
    onPageChange,
    onCreate,
}: Props) {
    const navigate = useNavigate();
    const showFooter = !loading && meta !== null && meta.total > 0;
    const hasFilters =
        Boolean(search) ||
        Boolean(dateFrom) ||
        Boolean(dateTo) ||
        status !== "all";

    return (
        <Card className="overflow-hidden">
            <CardHeader className="flex flex-col gap-4 border-b lg:flex-row lg:items-center lg:justify-between">
                <CardTitle className="text-base">
                    Cremation records
                </CardTitle>

                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                    <div className="relative sm:w-56">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            className="h-9 pl-9"
                            placeholder="Search case, name, provider..."
                            value={search}
                            onChange={(e) => onSearchChange(e.target.value)}
                        />
                    </div>

                    <div className="relative">
                        <CalendarRange className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            type="date"
                            className="h-9 pl-9"
                            aria-label="Date requested from"
                            value={dateFrom}
                            max={dateTo || undefined}
                            onChange={(e) => onDateFromChange(e.target.value)}
                        />
                    </div>

                    <div className="relative">
                        <CalendarRange className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            type="date"
                            className="h-9 pl-9"
                            aria-label="Date requested to"
                            value={dateTo}
                            min={dateFrom || undefined}
                            onChange={(e) => onDateToChange(e.target.value)}
                        />
                    </div>

                    {hasFilters && (
                        <Button
                            variant="ghost"
                            className="h-9"
                            onClick={onClearFilters}
                        >
                            Clear
                        </Button>
                    )}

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
                        Create Cremation Record
                    </Button>
                </div>
            </CardHeader>

            <CardContent className="p-0">
                {loading ? (
                    <div className="space-y-2 p-4">
                        {Array.from({ length: 5 }).map((_, index) => (
                            <Skeleton key={index} className="h-12 w-full" />
                        ))}
                    </div>
                ) : requests.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
                            <Inbox className="h-5 w-5 text-muted-foreground" />
                        </span>
                        <p className="text-sm font-medium">
                            No cremation records found
                        </p>
                        <p className="text-xs text-muted-foreground">
                            {hasFilters
                                ? "Try adjusting your filters."
                                : "Create a cremation request to start processing a case's cremation service."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-muted/40 hover:bg-muted/40">
                                    <TableHead className="w-[140px]">
                                        Request #
                                    </TableHead>
                                    <TableHead className="w-[120px]">
                                        Case #
                                    </TableHead>
                                    <TableHead>
                                        Client / Deceased
                                    </TableHead>
                                    <TableHead className="w-[120px]">
                                        Date Requested
                                    </TableHead>
                                    <TableHead>
                                        Service Provider
                                    </TableHead>
                                    <TableHead className="text-right">
                                        Estimated Cost
                                    </TableHead>
                                    <TableHead className="text-right">
                                        Final Cost
                                    </TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">
                                        Actions
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {requests.map((request) => {
                                    const status_ = jobStatusStyle(
                                        request.status
                                    );
                                    const fulfillment =
                                        request.job_fulfillment;

                                    return (
                                        <TableRow
                                            key={request.id}
                                            className="cursor-pointer"
                                            onClick={() =>
                                                navigate(
                                                    `/admin/cremation-records/${request.id}`
                                                )
                                            }
                                        >
                                            <TableCell className="font-mono text-xs text-muted-foreground">
                                                {fulfillment?.fulfillment_number ??
                                                    `#${request.id.slice(0, 8)}`}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">
                                                {request.funeral_case
                                                    ?.case_number ?? "—"}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <Flame className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                    <div className="min-w-0">
                                                        <p className="truncate font-medium">
                                                            {clientName(request)}
                                                        </p>
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            Deceased:{" "}
                                                            {deceasedName(
                                                                request
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                                {shortDate(request.created_at)}
                                            </TableCell>
                                            <TableCell>
                                                <p className="truncate font-medium">
                                                    {fulfillment
                                                        ? providerLabel(
                                                              fulfillment
                                                          )
                                                        : "—"}
                                                </p>
                                                {fulfillment?.provider_contact && (
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        {
                                                            fulfillment.provider_contact
                                                        }
                                                    </p>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {fulfillment?.estimated_cost !=
                                                null
                                                    ? money(
                                                          fulfillment.estimated_cost
                                                      )
                                                    : "—"}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold tabular-nums">
                                                {fulfillment?.total_cost != null
                                                    ? money(
                                                          fulfillment.total_cost
                                                      )
                                                    : "—"}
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
                                                            `/admin/cremation-records/${request.id}`
                                                        );
                                                    }}
                                                >
                                                    <Eye className="mr-1 h-3.5 w-3.5" />
                                                    View Details
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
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
                    itemLabel={meta.total === 1 ? "record" : "records"}
                />
            )}
        </Card>
    );
}
