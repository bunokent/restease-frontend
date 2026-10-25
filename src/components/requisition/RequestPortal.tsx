import { useSearchParams } from "react-router-dom";
import { useState } from "react";
import {
    Package,
    Briefcase,
    Plus,
    Wallet,
    ReceiptText,
    Banknote,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import ItemRequestForm from "./Item/ItemRequestForm";
import JobRequestForm from "./Job/JobRequestForm";
import CashDisbursementForm from "./cash/CashDisbursementForm";
import CashReimbursementForm from "./cash/CashReimbursementForm";
import CashAdvanceForm from "./cash/CashAdvanceForm";
import MyRequests, { type MyRequestsTab } from "./MyRequests";
import { cn } from "@/lib/utils";

const TAB_TITLES: Record<MyRequestsTab, string> = {
    items: "Item",
    jobs: "Job",
    disbursements: "Cash Disbursement",
    reimbursements: "Cash Reimbursement",
    advances: "Cash Advance",
};

const RequestPortal = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = (searchParams.get("tab") as MyRequestsTab) || "items";

    const [open, setOpen] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    const handleCreated = () => {
        setOpen(false);
        setRefreshKey((key) => key + 1);
    };

    const handleTabChange = (value: string) => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set("tab", value);
            return next;
        });
    };

    return (
        <div className="mx-auto w-full max-w-2xl pb-32">
            {/* Header + primary action */}
            <div className="mb-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="text-xl font-bold tracking-tight">
                        My Requests
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Track and create requests
                    </p>
                </div>
                <Button
                    className="h-10 shrink-0 rounded-full px-4"
                    onClick={() => setOpen(true)}
                >
                    <Plus className="mr-1 h-4 w-4" />
                    New
                </Button>
            </div>

            {/* Tabs — filter only */}
            <Tabs
                value={activeTab}
                onValueChange={handleTabChange}
                className="space-y-4"
            >
                <TabsList
                    className={cn(
                        "grid w-full h-auto grid-cols-2 sm:grid-cols-5",
                        "gap-1 p-1",
                        // Override shadcn's default h-9/h-10 and rounded-md
                        "data-[orientation=horizontal]:h-auto",
                    )}
                >
                    <TabsTrigger value="items" className="flex items-center gap-1.5">
                        <Package className="h-4 w-4" />
                        <span>Items</span>
                    </TabsTrigger>
                    <TabsTrigger value="jobs" className="flex items-center gap-1.5">
                        <Briefcase className="h-4 w-4" />
                        <span>Jobs</span>
                    </TabsTrigger>
                    <TabsTrigger
                        value="disbursements"
                        className="flex items-center gap-1.5"
                    >
                        <Wallet className="h-4 w-4" />
                        <span>Disburse</span>
                    </TabsTrigger>
                    <TabsTrigger
                        value="reimbursements"
                        className="flex items-center gap-1.5"
                    >
                        <ReceiptText className="h-4 w-4" />
                        <span>Reimburse</span>
                    </TabsTrigger>
                    <TabsTrigger
                        value="advances"
                        className="col-span-2 flex items-center justify-center gap-1.5 sm:col-span-1"
                    >
                        <Banknote className="h-4 w-4" />
                        <span>Cash Advance</span>
                    </TabsTrigger>
                </TabsList>
            </Tabs>

            {/* List — keyed by tab so it re-renders per tab */}
            <div className="mt-4">
                <MyRequests
                    key={`${activeTab}-${refreshKey}`}
                    type={activeTab}
                />
            </div>

            {/* Creation modal — bottom sheet on mobile, centered on desktop */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[92vh] overflow-y-auto rounded-t-3xl max-sm:top-auto max-sm:bottom-0 max-sm:left-1/2 max-sm:w-[92vw] max-sm:max-w-[450px] max-sm:-translate-x-1/2 max-sm:translate-y-0 max-sm:rounded-b-none sm:max-w-lg">
                    <DialogHeader className="shrink-0 border-b px-4 py-3 sm:px-6">
                        <DialogTitle>
                            New {TAB_TITLES[activeTab]} Request
                        </DialogTitle>
                    </DialogHeader>

                    <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
                        {activeTab === "items" && (
                            <ItemRequestForm onSuccess={handleCreated} />
                        )}
                        {activeTab === "jobs" && (
                            <JobRequestForm onSuccess={handleCreated} />
                        )}
                        {activeTab === "disbursements" && (
                            <CashDisbursementForm onSuccess={handleCreated} />
                        )}
                        {activeTab === "reimbursements" && (
                            <CashReimbursementForm onSuccess={handleCreated} />
                        )}
                        {activeTab === "advances" && (
                            <CashAdvanceForm onSuccess={handleCreated} />
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default RequestPortal;
