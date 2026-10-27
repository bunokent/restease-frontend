import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import PaginationFooter from "@/components/requisition/PaginationFooter";

interface CashAdvanceRow {
    id: string;
    advance_number: string;
    employee_id: string;
    advance_amount: number;
    actual_released_amount: number | null;
    required_date: string;
    released_at: string | null;
    payment_status: "ongoing" | "paid" | null;
    status: string;
    employee?: {
        id: string;
        first_name: string;
        last_name: string;
        middle_name: string | null;
        employee_id: string;
    } | null;
}

interface Props {
    data: CashAdvanceRow[];
    loading: boolean;
    page: number;
    lastPage: number;
    total: number;
    onPageChange: (page: number) => void;
    search: string;
    onSearchChange: (value: string) => void;
    onSearchSubmit: () => void;
}

const formatCurrency = (amount: number | null) => {
    if (amount === null || amount === undefined) return "—";
    return new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
    }).format(amount);
};

const formatDate = (date: string | null) => {
    if (!date) return "—";
    return new Date(date).toLocaleDateString("en-PH");
};

export default function CashAdvanceTable({
    data,
    loading,
    page,
    lastPage,
    total,
    onPageChange,
    search,
    onSearchChange,
    onSearchSubmit,
}: Props) {
    const [input, setInput] = useState(search);
    const navigate = useNavigate();

    return (
        <div className="space-y-4">
            <Card className="gap-0 overflow-hidden py-0">
                <CardContent className="p-0">
                    <div className="flex flex-col gap-3 border-b px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="relative w-full sm:max-w-xs">
                            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search advance no. or employee..."
                                value={input}
                                onChange={(e) => {
                                    setInput(e.target.value);
                                    onSearchChange(e.target.value);
                                    onSearchSubmit();
                                }}
                                className="h-9 pl-9 text-sm"
                            />
                        </div>
                    </div>

                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/50 hover:bg-muted/50">
                                <TableHead className="w-[180px] pl-6">Advance No.</TableHead>
                                <TableHead>Employee</TableHead>
                                <TableHead>Advance Amount</TableHead>
                                <TableHead>Released Amount</TableHead>
                                <TableHead>Released At</TableHead>
                                <TableHead>Payment Status</TableHead>
                                <TableHead className="w-[120px] pr-6 text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                        Loading...
                                    </TableCell>
                                </TableRow>
                            ) : data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                        No cash advances found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                data.map((row) => (
                                    <TableRow key={row.id} className="cursor-pointer transition-colors hover:bg-muted/30" onClick={() => navigate(`/hr/cash_advance/${row.id}`)}>
                                        <TableCell className="pl-6 font-mono text-xs font-medium whitespace-nowrap">
                                            {row.advance_number}
                                        </TableCell>
                                        <TableCell>
                                            {row.employee && (row.employee.last_name || row.employee.first_name)
                                                ? `${row.employee.last_name || ""}, ${row.employee.first_name || ""}${row.employee.middle_name ? " " + row.employee.middle_name : ""}`.trim().replace(/^,/, "—").replace(/,$/, "")
                                                : "—"}
                                        </TableCell>
                                        <TableCell>{formatCurrency(row.advance_amount)}</TableCell>
                                        <TableCell>{formatCurrency(row.actual_released_amount)}</TableCell>
                                        <TableCell>{formatDate(row.released_at)}</TableCell>
                                        <TableCell className="capitalize">{row.payment_status || "—"}</TableCell>
                                        <TableCell className="pr-6 text-right">
                                            <Button variant="ghost" size="sm" className="gap-1" onClick={(e) => { e.stopPropagation(); navigate(`/hr/cash_advance/${row.id}`); }}>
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
                {total > 0 && (
                    <PaginationFooter
                        currentPage={page}
                        lastPage={lastPage}
                        from={total > 0 ? (page - 1) * 10 + 1 : 0}
                        to={total > 0 ? Math.min(page * 10, total) : 0}
                        total={total}
                        onPageChange={onPageChange}
                        disabled={loading}
                        itemLabel="cash advances"
                    />
                )}
            </Card>

        </div>
    );
}
