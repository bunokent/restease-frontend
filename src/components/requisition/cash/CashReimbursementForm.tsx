import { useState } from "react";
import { AlertCircle, CalendarIcon, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import { createCashReimbursementRequest } from "@/services/requisition.service";
import type { PaymentMethod } from "@/types/requisition.type";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from "./constants";

import { toast } from "sonner";
import type { AxiosError } from "axios";

interface Props {
    onSuccess?: () => void;
}

function FieldError({ message }: { message?: string }) {
    if (!message) return null;
    return (
        <p className="text-sm font-medium text-destructive" role="alert">
            {message}
        </p>
    );
}

const today = () => new Date().toISOString().split("T")[0];

export default function CashReimbursementForm({ onSuccess }: Props) {
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string[]> | null>(null);

    const [form, setForm] = useState({
        expense_date: today(),
        expense_category: "",
        expense_description: "",
        business_justification: "",
        reimbursement_amount: "",
        payment_method: "cash" as PaymentMethod,
        remarks: "",
    });
    const [receipt, setReceipt] = useState<File | null>(null);

    function updateField(field: keyof typeof form, value: string) {
        setErrors((prev) => {
            if (!prev?.[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return Object.keys(next).length ? next : null;
        });

        setForm((prev) => ({ ...prev, [field]: value }));
    }

    function resetForm() {
        setForm({
            expense_date: today(),
            expense_category: "",
            expense_description: "",
            business_justification: "",
            reimbursement_amount: "",
            payment_method: "cash",
            remarks: "",
        });
        setReceipt(null);
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        setErrors(null);

        try {
            await createCashReimbursementRequest({
                expense_date: form.expense_date,
                expense_category: form.expense_category,
                expense_description: form.expense_description,
                business_justification: form.business_justification,
                reimbursement_amount: Number(form.reimbursement_amount),
                payment_method: form.payment_method,
                receipt,
                remarks: form.remarks || null,
            });

            toast.success("Cash reimbursement request created successfully!");
            resetForm();
            onSuccess?.();
        } catch (error) {
            const axiosError = error as AxiosError;

            if (axiosError.status === 422) {
                const responseData = axiosError.response?.data as {
                    errors?: Record<string, string[]>;
                    message?: string;
                };

                const fieldErrors = responseData?.errors;
                const hasFieldErrors =
                    !!fieldErrors && Object.keys(fieldErrors).length > 0;

                if (hasFieldErrors) {
                    setErrors(fieldErrors);
                } else {
                    toast.error(responseData?.message || "Validation failed");
                }
            } else {
                const errorMessage =
                    (axiosError.response?.data as { message?: string })
                        ?.message || "An error occurred";
                toast.error(errorMessage);
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {errors && Object.keys(errors).length > 0 && (
                <div className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>Please fix the errors below before submitting.</span>
                </div>
            )}

            <Card>
                <CardContent className="space-y-5 pt-6">
                    {/* Expense date + category */}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label>Expense Date *</Label>
                            <div className="relative">
                                <CalendarIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="date"
                                    max={today()}
                                    className="pl-10"
                                    value={form.expense_date}
                                    onChange={(e) =>
                                        updateField(
                                            "expense_date",
                                            e.target.value
                                        )
                                    }
                                    disabled={loading}
                                    aria-invalid={!!errors?.["expense_date"]}
                                />
                            </div>
                            <FieldError
                                message={errors?.["expense_date"]?.[0]}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Expense Category *</Label>
                            <Select
                                value={form.expense_category}
                                onValueChange={(value) =>
                                    updateField("expense_category", value || "")
                                }
                                disabled={loading}
                            >
                                <SelectTrigger
                                    className="w-full"
                                    aria-invalid={
                                        !!errors?.["expense_category"]
                                    }
                                >
                                    <SelectValue>
                                        {form.expense_category ||
                                            "Select a category"}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {EXPENSE_CATEGORIES.map((category) => (
                                        <SelectItem
                                            key={category}
                                            value={category}
                                        >
                                            {category}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FieldError
                                message={errors?.["expense_category"]?.[0]}
                            />
                        </div>
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                        <Label>Expense Description *</Label>
                        <Textarea
                            rows={3}
                            placeholder="Describe what was purchased or paid for..."
                            value={form.expense_description}
                            onChange={(e) =>
                                updateField(
                                    "expense_description",
                                    e.target.value
                                )
                            }
                            disabled={loading}
                            aria-invalid={!!errors?.["expense_description"]}
                        />
                        <FieldError
                            message={errors?.["expense_description"]?.[0]}
                        />
                    </div>

                    {/* Business justification */}
                    <div className="space-y-2">
                        <Label>Business Justification *</Label>
                        <Textarea
                            rows={3}
                            placeholder="Explain how this expense benefited the business..."
                            value={form.business_justification}
                            onChange={(e) =>
                                updateField(
                                    "business_justification",
                                    e.target.value
                                )
                            }
                            disabled={loading}
                            aria-invalid={
                                !!errors?.["business_justification"]
                            }
                        />
                        <FieldError
                            message={errors?.["business_justification"]?.[0]}
                        />
                    </div>

                    {/* Amount + payment method */}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label>Reimbursement Amount (₱) *</Label>
                            <Input
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="0.00"
                                value={form.reimbursement_amount}
                                onChange={(e) =>
                                    updateField(
                                        "reimbursement_amount",
                                        e.target.value
                                    )
                                }
                                disabled={loading}
                                aria-invalid={
                                    !!errors?.["reimbursement_amount"]
                                }
                            />
                            <FieldError
                                message={errors?.["reimbursement_amount"]?.[0]}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Preferred Payment Method *</Label>
                            <Select
                                value={form.payment_method}
                                onValueChange={(value) =>
                                    updateField(
                                        "payment_method",
                                        value || "cash"
                                    )
                                }
                                disabled={loading}
                            >
                                <SelectTrigger
                                    className="w-full"
                                    aria-invalid={
                                        !!errors?.["payment_method"]
                                    }
                                >
                                    <SelectValue>
                                        {PAYMENT_METHODS.find(
                                            (method) =>
                                                method.value ===
                                                form.payment_method
                                        )?.label ||
                                            "Select payment method"}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {PAYMENT_METHODS.map((method) => (
                                        <SelectItem
                                            key={method.value}
                                            value={method.value}
                                        >
                                            {method.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FieldError
                                message={errors?.["payment_method"]?.[0]}
                            />
                        </div>
                    </div>

                    {/* Receipt */}
                    <div className="space-y-2">
                        <Label>Receipt / Proof of Payment</Label>
                        <Input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={(e) =>
                                setReceipt(e.target.files?.[0] ?? null)
                            }
                            disabled={loading}
                            aria-invalid={!!errors?.["receipt"]}
                        />
                        <p className="text-xs text-muted-foreground">
                            Optional. PDF, JPG, JPEG, or PNG up to 5MB.
                        </p>
                        <FieldError message={errors?.["receipt"]?.[0]} />
                    </div>

                    {/* Remarks */}
                    <div className="space-y-2">
                        <Label>Remarks</Label>
                        <Textarea
                            rows={3}
                            placeholder="Optional additional notes..."
                            value={form.remarks}
                            onChange={(e) =>
                                updateField("remarks", e.target.value)
                            }
                            disabled={loading}
                            aria-invalid={!!errors?.["remarks"]}
                        />
                        <FieldError message={errors?.["remarks"]?.[0]} />
                    </div>
                </CardContent>
            </Card>

            <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Reimbursement Request
            </Button>
        </form>
    );
}
