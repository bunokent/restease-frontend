import { useState } from "react";
import {
    useLoaderData,
    useNavigate,
    type LoaderFunctionArgs,
} from "react-router-dom";
import { ArrowLeftIcon, Banknote, Calendar, CircleDollarSign, Eye, FileText, Percent, Search, User, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useGoBack } from "@/hooks/useGoBack";
import PaginationFooter from "@/components/requisition/PaginationFooter";
import { fetchHRCashAdvance } from "@/services/requisition.service";

const PER_PAGE = 10;

interface CashAdvancePayslip {
    id: string;
    payslip_number?: string | null;
    status?: string | null;
    payroll_period?: { start_date: string; end_date: string } | null;
    gross_amount?: number | null;
    total_deductions?: number | null;
    net_amount?: number | null;
    amount_deducted?: number | null;
    received_at?: string | null;
}

interface CashAdvanceDetailsData {
    cash_advance?: {
        advance_number?: string;
        payment_status?: string;
        released_at?: string | null;
        advance_amount?: number | null;
        actual_released_amount?: number | null;
        employee?: {
            first_name?: string | null;
            last_name?: string | null;
            middle_name?: string | null;
        } | null;
    };
    payslips?: CashAdvancePayslip[];
    summary?: { total_deducted?: number };
}

const formatCurrency = (amount: number | null | undefined) => {
    if (amount === null || amount === undefined) return "—";
    return new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
    }).format(amount);
};

const formatDate = (date: string | null | undefined) => {
    if (!date) return "—";
    return new Date(date).toLocaleDateString("en-PH");
};

function Stat({
    label,
    value,
    icon: Icon,
    valueClassName,
}: {
    label: string;
    value: string;
    icon: React.ComponentType<{ className?: string }>;
    valueClassName?: string;
}) {
    return (
        <div className="bg-background p-4">
            <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                <Icon className="h-3 w-3" />
                {label}
            </div>
            <p className={cn("truncate font-mono text-sm font-semibold tabular-nums", valueClassName)}>
                {value}
            </p>
        </div>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export const cashAdvanceDetailsLoader = async ({ params }: LoaderFunctionArgs) => {
    try {
        const id = params.id ?? "";
        const response = await fetchHRCashAdvance(id);
        return response;
    } catch (error) {
        console.error(error);
    }
};

export default function HRCashAdvanceDetails() {
    const data = useLoaderData<CashAdvanceDetailsData>();
    const navigate = useNavigate();
    const back = useGoBack();
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    if (!data?.cash_advance) {
        return (
            <div className="p-5">
                <Button
                    size="icon"
                    className="w- mb-2 flex w-fit cursor-pointer gap-2 p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
                    onClick={back}
                >
                    <ArrowLeftIcon className="h-5 w-5" />
                    Return
                </Button>
                <p className="mt-4">Cash advance not found</p>
            </div>
        );
    }

    const advance = data.cash_advance;
    const filteredPayslips = (data.payslips || []).filter((ps) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
            (ps.payslip_number || "").toLowerCase().includes(q) ||
            (ps.status || "").toLowerCase().includes(q)
        );
    });

    const totalPayslips = filteredPayslips.length;
    const lastPage = Math.max(1, Math.ceil(totalPayslips / PER_PAGE));
    const currentPage = Math.min(page, lastPage);
    const payslips = filteredPayslips.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);
    const summary = data.summary || {};

    const employeeName = advance.employee
        ? `${advance.employee.last_name || ""}, ${advance.employee.first_name || ""}${advance.employee.middle_name ? " " + advance.employee.middle_name : ""}`.trim()
        : "—";

    const actualAmount = advance.actual_released_amount ?? advance.advance_amount ?? 0;
    const totalDeducted = summary.total_deducted ?? 0;
    const balance = Math.max(0, actualAmount - totalDeducted);

    // Status badge styles
    const paymentStatusStyle = (status: string) => {
        switch (status) {
            case "ongoing":
                return "bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400";
            case "paid":
                return "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400";
            default:
                return "bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-900/30 dark:text-gray-400";
        }
    };

    return (
        <div className="p-5">
            <div>
                <Button
                    size="icon"
                    className="w- mb-2 flex w-fit cursor-pointer gap-2 p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
                    onClick={back}
                >
                    <ArrowLeftIcon className="h-5 w-5" />
                    Return
                </Button>
                <div>
                    {/* Hero banner — cash advance identity + stats */}
                    <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
                        <div
                            aria-hidden
                            className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
                        />

                        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                            <div className="space-y-3">
                                <div>
                                    <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                                        Cash Advance Details
                                    </p>
                                    <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
                                        {advance.advance_number}
                                    </h1>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge
                                        variant="outline"
                                        className="gap-1.5 rounded-full text-xs font-medium"
                                    >
                                        <User className="h-3 w-3" />
                                        {employeeName}
                                    </Badge>
                                    <Badge
                                        className={cn("gap-1.5 rounded-full text-xs font-medium", paymentStatusStyle(advance.payment_status || ""))}
                                    >
                                        <Banknote className="h-3 w-3" />
                                        {advance.payment_status ? advance.payment_status.charAt(0).toUpperCase() + advance.payment_status.slice(1) : "—"}
                                    </Badge>
                                    {advance.released_at && (
                                        <Badge variant="secondary" className="gap-1.5 rounded-full text-xs font-medium">
                                            <Calendar className="h-3 w-3" />
                                            Released: {formatDate(advance.released_at)}
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Pay strip — primary info */}
                        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border lg:grid-cols-3">
                            <Stat
                                label="Advance Amount"
                                value={formatCurrency(advance.advance_amount)}
                                icon={Banknote}
                            />
                            <Stat
                                label="Released Amount"
                                value={formatCurrency(advance.actual_released_amount ?? advance.advance_amount)}
                                icon={CircleDollarSign}
                            />
                            <Stat
                                label="Total Deducted"
                                value={`−${formatCurrency(totalDeducted)}`}
                                icon={Percent}
                                valueClassName="text-red-600 dark:text-red-400"
                            />
                        </div>

                        {/* Balance strip */}
                        <div className="relative mt-3 grid grid-cols-1 gap-px overflow-hidden rounded-xl border bg-border">
                            <Stat
                                label="Remaining Balance"
                                value={formatCurrency(balance)}
                                icon={Wallet}
                                valueClassName="text-lg sm:text-xl text-primary"
                            />
                        </div>
                    </div>

                    {/* Connected Payslips */}
                    <Card className="gap-0 overflow-hidden py-0">
                        <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/40 px-6 py-4">
                            <h2 className="flex items-center gap-2 text-base font-semibold">
                                <FileText className="h-4 w-4" />
                                Connected Payslips
                            </h2>
                            <div className="relative w-64">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search payslip no. or status..."
                                    value={search}
                                    onChange={(e) => {
                                        setSearch(e.target.value);
                                        setPage(1);
                                    }}
                                    className="h-9 pl-9 text-sm"
                                />
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                                        <TableHead className="w-[180px] pl-6">Payslip No.</TableHead>
                                        <TableHead>Period</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Gross</TableHead>
                                        <TableHead className="text-right">Deductions</TableHead>
                                        <TableHead className="text-right">Net</TableHead>
                                        <TableHead className="text-right">Amount Deducted</TableHead>
                                        <TableHead>Date Paid</TableHead>
                                        <TableHead className="w-[120px] pr-6 text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {(data.payslips || []).length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                                                No payslips connected yet
                                            </TableCell>
                                        </TableRow>
                                    ) : payslips.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                                                No payslips match your search
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        payslips.map((ps) => (
                                            <TableRow key={ps.id} className="cursor-pointer transition-colors hover:bg-muted/30" onClick={() => navigate(`/hr/payslips/${ps.id}`)}>
                                                <TableCell className="pl-6 font-mono text-xs font-medium whitespace-nowrap">{ps.payslip_number || "—"}</TableCell>
                                                <TableCell>
                                                    {ps.payroll_period
                                                        ? `${formatDate(ps.payroll_period.start_date)} - ${formatDate(ps.payroll_period.end_date)}`
                                                        : "—"}
                                                </TableCell>
                                                <TableCell className="capitalize">{ps.status}</TableCell>
                                                <TableCell className="text-right">{formatCurrency(ps.gross_amount)}</TableCell>
                                                <TableCell className="text-right">{formatCurrency(ps.total_deductions)}</TableCell>
                                                <TableCell className="text-right">{formatCurrency(ps.net_amount)}</TableCell>
                                                <TableCell className="text-right">{formatCurrency(ps.amount_deducted)}</TableCell>
                                                <TableCell>{formatDate(ps.received_at)}</TableCell>
                                                <TableCell className="pr-6 text-right">
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="gap-1"
                                                        onClick={(e) => { e.stopPropagation(); navigate(`/hr/payslips/${ps.id}`); }}
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                        View
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                        {(data.payslips || []).length > 0 && filteredPayslips.length > 0 && (
                            <PaginationFooter
                                currentPage={currentPage}
                                lastPage={lastPage}
                                from={totalPayslips > 0 ? (currentPage - 1) * PER_PAGE + 1 : 0}
                                to={totalPayslips > 0 ? Math.min(currentPage * PER_PAGE, totalPayslips) : 0}
                                total={totalPayslips}
                                onPageChange={setPage}
                                itemLabel="payslips"
                            />
                        )}
                    </Card>
                </div>
            </div>
        </div>
    );
}