import { Calendar, ChevronRight, User } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type {
    CashDisbursementRequest,
    CashReimbursementRequest,
} from "@/types/requisition.type";
import {
    cashStatusStyle,
    employeeName,
    money,
    shortDate,
} from "./constants";

type Props =
    | {
          kind: "disbursement";
          request: CashDisbursementRequest;
          onView: () => void;
      }
    | {
          kind: "reimbursement";
          request: CashReimbursementRequest;
          onView: () => void;
      };

export default function CashRequestCard({ kind, request, onView }: Props) {
    const status = cashStatusStyle(request.status);

    const number =
        kind === "disbursement"
            ? request.request_number
            : request.reimbursement_number;
    const title =
        kind === "disbursement"
            ? request.purpose
            : request.expense_description;
    const amount =
        kind === "disbursement"
            ? request.requested_amount
            : request.reimbursement_amount;
    const dateValue =
        kind === "disbursement"
            ? request.required_disbursement_date
            : request.expense_date;
    const dateLabel = kind === "disbursement" ? "Required by" : "Expense date";

    return (
        <Card className="transition-shadow hover:shadow-md">
            <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs text-muted-foreground">
                                {number}
                            </span>
                            <Badge
                                variant="outline"
                                className={status.className}
                            >
                                {status.label}
                            </Badge>
                        </div>

                        <p className="line-clamp-2 text-sm font-medium">
                            {title}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                                <User className="h-3.5 w-3.5" />
                                {employeeName(request.employee)}
                            </span>
                            <span className="flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5" />
                                {dateLabel}: {shortDate(dateValue)}
                            </span>
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                        <span className="text-sm font-semibold">
                            {money(amount)}
                        </span>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={onView}
                        >
                            View
                            <ChevronRight className="ml-1 h-3.5 w-3.5" />
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
