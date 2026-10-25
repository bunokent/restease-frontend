import { Eye, Inbox, RefreshCw, Search } from "lucide-react";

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

import type {
    CashAdvanceRequest,
    CashDisbursementRequest,
    CashRequest,
    CashRequestKind,
    CashRequestPagination,
    CashReimbursementRequest,
} from "@/types/requisition.type";

import {
    cashStatusStyle,
    employeeName,
    kindLabel,
    money,
    shortDate,
} from "../constants";

interface Props {
    kind: CashRequestKind;
    requests: CashRequest[];
    loading: boolean;
    status: string;
    search: string;
    onSearchChange: (value: string) => void;
    onRefresh: () => void;
    onReview: (request: CashRequest) => void;
    meta: CashRequestPagination<CashRequest> | null;
    onPageChange: (page: number) => void;
}

/**
 * Presentational desktop table for the admin cash-request queue. Filtering,
 * pagination and navigation to the processing page are owned by
 * {@link AdminCashRequestsPanel}.
 */
export default function AdminCashRequestTable({
    kind,
    requests,
    loading,
    status,
    search,
    onSearchChange,
    onRefresh,
    onReview,
    meta,
    onPageChange,
}: Props) {
    const showFooter = !loading && meta !== null && meta.total > 0;

    return (
        <Card className="overflow-hidden">
            <CardHeader className="flex flex-col gap-4 border-b md:flex-row md:items-center md:justify-between">
                <CardTitle className="text-base">
                    {kindLabel(kind)} requests
                </CardTitle>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative sm:w-64">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            className="h-9 pl-9"
                            placeholder="Search number, employee..."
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
                                <TableHead className="w-[140px]">
                                    Request #
                                </TableHead>
                                <TableHead>Employee</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead className="text-right">
                                    Amount
                                </TableHead>
                                <TableHead>
                                    {kind === "disbursement"
                                        ? "Needed by"
                                        : kind === "advance"
                                          ? "Required by"
                                          : "Expense date"}
                                </TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                    Action
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {requests.map((request) => {
                                const status_ = cashStatusStyle(
                                    request.status,
                                    kind
                                );
                                const number =
                                    kind === "disbursement"
                                        ? (request as CashDisbursementRequest)
                                              .request_number
                                        : kind === "advance"
                                          ? (request as CashAdvanceRequest)
                                                .advance_number
                                          : (
                                                request as CashReimbursementRequest
                                            ).reimbursement_number;
                                const amount =
                                    kind === "disbursement"
                                        ? (request as CashDisbursementRequest)
                                              .requested_amount
                                        : kind === "advance"
                                          ? (request as CashAdvanceRequest)
                                                .advance_amount
                                          : (
                                                request as CashReimbursementRequest
                                            ).reimbursement_amount;
                                const dateValue =
                                    kind === "disbursement"
                                        ? (
                                              request as CashDisbursementRequest
                                          ).required_disbursement_date
                                        : kind === "advance"
                                          ? (request as CashAdvanceRequest)
                                                .required_date
                                          : (
                                                request as CashReimbursementRequest
                                            ).expense_date;
                                const category =
                                    kind === "advance"
                                        ? "—"
                                        : (
                                              request as
                                                  | CashDisbursementRequest
                                                  | CashReimbursementRequest
                                          ).expense_category;

                                return (
                                    <TableRow
                                        key={request.id}
                                        className="cursor-pointer"
                                        onClick={() => onReview(request)}
                                    >
                                        <TableCell className="font-mono text-xs text-muted-foreground">
                                            {number}
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {employeeName(request.employee)}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {category}
                                        </TableCell>
                                        <TableCell className="text-right font-semibold tabular-nums">
                                            {money(amount)}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {shortDate(dateValue)}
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
                                                    onReview(request);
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
