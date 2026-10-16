import { useState } from "react";
import { ReceiptText, Wallet } from "lucide-react";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CashRequestKind } from "@/types/requisition.type";

import AdminCashRequestTable from "./AdminCashRequestTable";

/**
 * Admin-only processing workspace. Disbursement and reimbursement queues live
 * on one page, switched with tabs, and each renders a desktop data table with
 * an inline review dialog.
 */
export default function AdminCashRequestsPanel() {
    const [tab, setTab] = useState<CashRequestKind>("disbursement");

    return (
        <div className="mx-auto w-full max-w-6xl space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">
                    Cash Requests
                </h1>
                <p className="text-sm text-muted-foreground">
                    Review, approve, reject, and release employee cash
                    disbursement and reimbursement requests.
                </p>
            </div>

            <Tabs
                value={tab}
                onValueChange={(value) => setTab(value as CashRequestKind)}
            >
                <TabsList className="grid w-full max-w-md grid-cols-2">
                    <TabsTrigger
                        value="disbursement"
                        className="flex items-center gap-1.5"
                    >
                        <Wallet className="h-4 w-4" />
                        Disbursements
                    </TabsTrigger>
                    <TabsTrigger
                        value="reimbursement"
                        className="flex items-center gap-1.5"
                    >
                        <ReceiptText className="h-4 w-4" />
                        Reimbursements
                    </TabsTrigger>
                </TabsList>
            </Tabs>

            <AdminCashRequestTable key={tab} kind={tab} />
        </div>
    );
}
