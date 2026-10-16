import { useEffect, useMemo, useState } from "react";
import { Eye, Inbox, RefreshCw, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    fetchCashDisbursementRequests,
    fetchCashReimbursementRequests,
} from "@/services/requisition.service";
import type {
    CashDisbursementRequest,
    CashRequest,
    CashRequestKind,
    CashReimbursementRequest,
} from "@/types/requisition.type";

import { toast } from "sonner";

import AdminCashRequestReviewDialog from "./AdminCashRequestReviewDialog";
import {
    cashStatusStyle,
    employeeName,
    money,
    releaseStatusForKind,
    shortDate,
} from "../constants";

interface Props {
    kind: CashRequestKind;
}

export default function AdminCashRequestTable({ kind }: Props) {
    const releaseStatus = releaseStatusForKind(kind);

    const statusOptions = useMemo(
        () => [
            { value: "all", label: "All statuses" },
            { value: "pending", label: "Pending" },
            { value: "approved", label: "Approved" },
            { value: "rejected", label: "Rejected" },
            {
                value: releaseStatus,
                label: releaseStatus === "disbursed" ? "Disbursed" : "Paid",
            },
            { value: "cancelled", label: "Cancelled" },
        ],
        [releaseStatus]
    );

    const [requests, setRequests] = useState<CashRequest[]>([]);
    const [status, setStatus] = useState("all");
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<CashRequest | null>(null);

    // Debounce the search box so we don't refetch on every keystroke.
    useEffect(() => {
        const timer = setTimeout(() => setQuery(search.trim()), 350);
        return () => clearTimeout(timer);
    }, [search]);

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kind, status, query]);

    async function load() {
        setLoading(true);
        try {
            const params = {
                scope: "all" as const,
                status,
                search: query || undefined,
            };

            const data =
                kind === "disbursement"
                    ? await fetchCashDisbursementRequests(params)
                    : await fetchCashReimbursementRequests(params);

            setRequests(data.requests);
        } catch (error) {
            console.error(error);
            toast.error("Failed to load cash requests.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <Card className="overflow-hidden">
            <CardHeader className="flex flex-col gap-4 border-b md:flex-row md:items-center md:justify-between">
                <CardTitle className="text-base">
                    {kind === "disbursement"
                        ? "Disbursement requests"
                        : "Reimbursement requests"}
                </CardTitle>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative sm:w-64">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            className="h-9 pl-9"
                            placeholder="Search number, employee, purpose..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <Select
                        value={status}
                        onValueChange={(value) => setStatus(value || "all")}
                    >
                        <SelectTrigger className="h-9 sm:w-40">
                            <SelectValue>
                                {statusOptions.find((o) => o.value === status)
                                    ?.label || "All statuses"}
                            </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                            {statusOptions.map((option) => (
                                <SelectItem
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9"
                        onClick={() => load()}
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
                            {status === "all" && !query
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
                                    request.status
                                );
                                const number =
                                    kind === "disbursement"
                                        ? (request as CashDisbursementRequest)
                                              .request_number
                                        : (
                                              request as CashReimbursementRequest
                                          ).reimbursement_number;
                                const amount =
                                    kind === "disbursement"
                                        ? (request as CashDisbursementRequest)
                                              .requested_amount
                                        : (
                                              request as CashReimbursementRequest
                                          ).reimbursement_amount;
                                const dateValue =
                                    kind === "disbursement"
                                        ? (
                                              request as CashDisbursementRequest
                                          ).required_disbursement_date
                                        : (
                                              request as CashReimbursementRequest
                                          ).expense_date;

                                return (
                                    <TableRow
                                        key={request.id}
                                        className="cursor-pointer"
                                        onClick={() => setSelected(request)}
                                    >
                                        <TableCell className="font-mono text-xs text-muted-foreground">
                                            {number}
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {employeeName(request.employee)}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {request.expense_category}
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
                                                    setSelected(request);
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

                {!loading && requests.length > 0 && (
                    <p className="border-t px-4 py-2 text-xs text-muted-foreground">
                        {requests.length}{" "}
                        {requests.length === 1 ? "request" : "requests"}
                    </p>
                )}
            </CardContent>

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
        </Card>
    );
}
