import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Banknote, Calendar, FileText, User } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { fetchHRCashAdvance } from "@/services/requisition.service";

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

export default function HRCashAdvanceShow() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>(null);

    useEffect(() => {
        if (!id) return;
        load();
    }, [id]);

    async function load() {
        setLoading(true);
        try {
            const res = await fetchHRCashAdvance(id!);
            setData(res);
        } catch (error) {
            console.error(error);
            setData(null);
        } finally {
            setLoading(false);
        }
    }

    if (loading) {
        return (
            <div className="p-6">
                <p>Loading...</p>
            </div>
        );
    }

    if (!data?.cash_advance) {
        return (
            <div className="p-6">
                <Button variant="ghost" onClick={() => navigate(-1)}>
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back
                </Button>
                <p className="mt-4">Cash advance not found</p>
            </div>
        );
    }

    const advance = data.cash_advance;
    const payslips = data.payslips || [];
    const summary = data.summary || {};

    const employeeName = advance.employee
        ? `${advance.employee.last_name || ""}, ${advance.employee.first_name || ""}${advance.employee.middle_name ? " " + advance.employee.middle_name : ""}`.trim()
        : "—";

    return (
        <div className="flex flex-col h-full">
            <div className="flex items-center justify-between border-b px-6 py-4">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" onClick={() => navigate("/hr/cash-advance")}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Button>
                    <div>
                        <h1 className="text-2xl font-semibold">{advance.advance_number}</h1>
                        <p className="text-sm text-muted-foreground">Cash Advance Details</p>
                    </div>
                </div>
            </div>

            <div className="px-6 py-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                                <User className="h-4 w-4" />
                                Employee
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="font-medium">{employeeName || "—"}</p>
                            <p className="text-sm text-muted-foreground">{advance.employee?.employee_id || ""}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                                <Banknote className="h-4 w-4" />
                                Amount
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="font-medium">{formatCurrency(advance.actual_released_amount || advance.advance_amount)}</p>
                            <p className="text-sm text-muted-foreground">Released: {formatCurrency(advance.actual_released_amount)}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Status
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="font-medium capitalize">{advance.payment_status || "—"}</p>
                            <p className="text-sm text-muted-foreground capitalize">{advance.status}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                                <FileText className="h-4 w-4" />
                                Deduction Summary
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="font-medium">Total Deducted: {formatCurrency(summary.total_deducted || 0)}</p>
                            <p className="text-sm text-muted-foreground">Balance: {formatCurrency(summary.balance || 0)}</p>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Cash Advance Details</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <p className="text-sm text-muted-foreground">Advance Number</p>
                            <p className="font-medium">{advance.advance_number}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Advance Amount</p>
                            <p className="font-medium">{formatCurrency(advance.advance_amount)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Required Date</p>
                            <p className="font-medium">{formatDate(advance.required_date)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Actual Released Amount</p>
                            <p className="font-medium">{formatCurrency(advance.actual_released_amount)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Released At</p>
                            <p className="font-medium">{formatDate(advance.released_at)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Payment Method</p>
                            <p className="font-medium capitalize">{advance.actual_payment_method || advance.payment_method || "—"}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Reference Number</p>
                            <p className="font-medium">{advance.reference_number || "—"}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Payment Status</p>
                            <p className="font-medium capitalize">{advance.payment_status || "—"}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Remarks</p>
                            <p className="font-medium">{advance.remarks || "—"}</p>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Connected Payslips</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Payslip No.</TableHead>
                                        <TableHead>Period</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Gross</TableHead>
                                        <TableHead>Deductions</TableHead>
                                        <TableHead>Net</TableHead>
                                        <TableHead>Amount Deducted</TableHead>
                                        <TableHead>Date Paid</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {payslips.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={8} className="text-center py-8">
                                                No payslips connected yet
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        payslips.map((ps: any) => (
                                            <TableRow key={ps.id}>
                                                <TableCell className="font-medium">{ps.payslip_number || "—"}</TableCell>
                                                <TableCell>
                                                    {ps.payroll_period
                                                        ? `${formatDate(ps.payroll_period.start_date)} - ${formatDate(ps.payroll_period.end_date)}`
                                                        : "—"}
                                                </TableCell>
                                                <TableCell className="capitalize">{ps.status}</TableCell>
                                                <TableCell>{formatCurrency(ps.gross_amount)}</TableCell>
                                                <TableCell>{formatCurrency(ps.total_deductions)}</TableCell>
                                                <TableCell>{formatCurrency(ps.net_amount)}</TableCell>
                                                <TableCell>{formatCurrency(ps.amount_deducted)}</TableCell>
                                                <TableCell>{formatDate(ps.date_paid)}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
