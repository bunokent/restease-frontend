import { useEffect, useState } from "react";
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

import { fetchJobRequests } from "@/services/requisition.service";
import type { JobRequest } from "@/types/requisition.type";

import { toast } from "sonner";

import AdminJobRequestReviewDialog from "./AdminJobRequestReviewDialog";
import { employeeName, jobStatusStyle, roleLabel, shortDate } from "./constants";

const STATUS_OPTIONS = [
    { value: "all", label: "All statuses" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "disapproved", label: "Disapproved" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
];

export default function AdminJobRequestTable() {
    const [requests, setRequests] = useState<JobRequest[]>([]);
    const [status, setStatus] = useState("all");
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<JobRequest | null>(null);

    // Debounce the search box so we don't refetch on every keystroke.
    useEffect(() => {
        const timer = setTimeout(() => setQuery(search.trim()), 350);
        return () => clearTimeout(timer);
    }, [search]);

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status, query]);

    async function load() {
        setLoading(true);
        try {
            const data = await fetchJobRequests({
                status,
                search: query || undefined,
            });

            // The active request may have just changed; refresh it in place
            // so the review dialog keeps showing up-to-date data.
            setRequests(data.requests);
            setSelected((current) =>
                current
                    ? (data.requests.find((r) => r.id === current.id) ?? null)
                    : null
            );
        } catch (error) {
            console.error(error);
            toast.error("Failed to load job requests.");
        } finally {
            setLoading(false);
        }
    }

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
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <Select
                        value={status}
                        onValueChange={(value) => setStatus(value || "all")}
                    >
                        <SelectTrigger className="h-9 sm:w-40">
                            <SelectValue>
                                {STATUS_OPTIONS.find((o) => o.value === status)
                                    ?.label || "All statuses"}
                            </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                            {STATUS_OPTIONS.map((option) => (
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
                                <TableHead className="w-[120px]">
                                    Request #
                                </TableHead>
                                <TableHead>Employee</TableHead>
                                <TableHead>Job type</TableHead>
                                <TableHead>Role</TableHead>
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
                                        onClick={() => setSelected(request)}
                                    >
                                        <TableCell className="font-mono text-xs text-muted-foreground">
                                            #{request.id.slice(0, 8)}
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {employeeName(request.employee)}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {request.job_type?.name || "—"}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {roleLabel(request.emp_role)}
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

            {selected && (
                <AdminJobRequestReviewDialog
                    request={selected}
                    onChanged={load}
                    onOpenChange={(open) => !open && setSelected(null)}
                />
            )}
        </Card>
    );
}
