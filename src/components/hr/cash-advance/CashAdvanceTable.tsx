import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Eye, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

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

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSearchChange(input);
        onSearchSubmit();
    };

    return (
        <div className="space-y-4">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by advance no. or employee..."
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        className="pl-8"
                    />
                </div>
                <Button type="submit" variant="outline">
                    Search
                </Button>
            </form>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Advance No.</TableHead>
                            <TableHead>Employee</TableHead>
                            <TableHead>Advance Amount</TableHead>
                            <TableHead>Released Amount</TableHead>
                            <TableHead>Released At</TableHead>
                            <TableHead>Payment Status</TableHead>
                            <TableHead className="w-[60px]"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-8">
                                    Loading...
                                </TableCell>
                            </TableRow>
                        ) : data.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-8">
                                    No cash advances found
                                </TableCell>
                            </TableRow>
                        ) : (
                            data.map((row) => (
                                <TableRow key={row.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate(`/hr/cash-advance/${row.id}`)}>
                                    <TableCell className="font-medium">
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
                                    <TableCell>
                                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/hr/cash-advance/${row.id}`); }}>
                                            <Eye className="h-4 w-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                    {total} result{total !== 1 ? "s" : ""}
                </p>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onPageChange(page - 1)}
                        disabled={page <= 1 || loading}
                    >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                    </Button>
                    <span className="text-sm">
                        Page {page} of {lastPage}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onPageChange(page + 1)}
                        disabled={page >= lastPage || loading}
                    >
                        Next
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
}
