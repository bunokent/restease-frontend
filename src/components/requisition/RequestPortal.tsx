import { useSearchParams } from "react-router-dom";
import { useState } from "react";
import {
    Package,
    Briefcase,
    Plus,
    Wallet,
    ReceiptText,
    Banknote,
    LockKeyhole,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import EmptyState from "@/components/EmptyState";

import { useAuth } from "@/contexts/AuthContext";
import { RequisitionPermission } from "@/constants/Permissions";
import { cn } from "@/lib/utils";

import ItemRequestForm from "./Item/ItemRequestForm";
import JobRequestForm from "./Job/JobRequestForm";
import CashDisbursementForm from "./cash/CashDisbursementForm";
import CashReimbursementForm from "./cash/CashReimbursementForm";
import CashAdvanceForm from "./cash/CashAdvanceForm";
import MyRequests, { type MyRequestsTab } from "./MyRequests";

type RequestTab = {
    value: MyRequestsTab;
    label: string;
    icon: React.ElementType;
    permission: string;
};

const REQUEST_TABS: RequestTab[] = [
    {
        value: "items",
        label: "Items",
        icon: Package,
        permission: RequisitionPermission.CAN_REQUEST_ITEM,
    },
    {
        value: "jobs",
        label: "Jobs",
        icon: Briefcase,
        permission: RequisitionPermission.CAN_REQUEST_JOB,
    },
    {
        value: "disbursements",
        label: "Disburse",
        icon: Wallet,
        permission: RequisitionPermission.CAN_REQUEST_DISBURSEMENT,
    },
    {
        value: "reimbursements",
        label: "Reimburse",
        icon: ReceiptText,
        permission: RequisitionPermission.CAN_REQUEST_REIMBURSEMENT,
    },
    {
        value: "advances",
        label: "Cash Advance",
        icon: Banknote,
        permission: RequisitionPermission.CAN_REQUEST_CASH_ADVANCE,
    },
];

const TAB_TITLES: Record<MyRequestsTab, string> = {
    items: "Item",
    jobs: "Job",
    disbursements: "Cash Disbursement",
    reimbursements: "Cash Reimbursement",
    advances: "Cash Advance",
};

/** Keeps the tab strip full-width no matter how many tabs are unlocked. */
const TAB_GRID_CLASSES: Record<number, string> = {
    1: "grid-cols-1",
    2: "grid-cols-2",
    3: "grid-cols-2 sm:grid-cols-3",
    4: "grid-cols-2 sm:grid-cols-4",
    5: "grid-cols-2 sm:grid-cols-5",
};

const RequestPortal = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const { user } = useAuth();

    const [open, setOpen] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    // Only expose tabs the signed-in employee is allowed to use.
    const userPermissions = new Set(
        user?.permissions?.map((permission) => permission.name) ?? []
    );
    const allowedTabs = REQUEST_TABS.filter((tab) =>
        userPermissions.has(tab.permission)
    );
    const allowedValues = allowedTabs.map((tab) => tab.value);

    const requestedTab = searchParams.get("tab") as MyRequestsTab | null;
    const activeTab =
        requestedTab && allowedValues.includes(requestedTab)
            ? requestedTab
            : allowedValues[0];

    const handleCreated = () => {
        setOpen(false);
        setRefreshKey((key) => key + 1);
    };

    const handleTabChange = (value: string) => {
        if (!allowedValues.includes(value as MyRequestsTab)) return;

        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set("tab", value);
            return next;
        });
    };

    if (!activeTab) {
        return (
            <div className="mx-auto w-full max-w-2xl p-4 lg:max-w-3xl xl:max-w-4xl">
                <EmptyState
                    icon={LockKeyhole}
                    title="Requests unavailable"
                    description="Your account does not have permission to submit any request type. Contact your administrator if you believe this is a mistake."
                />
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-2xl pb-32 lg:max-w-3xl lg:pb-12 xl:max-w-4xl">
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
                        "grid w-full h-auto gap-1 p-1",
                        // Override shadcn's default h-9/h-10 and rounded-md
                        "data-[orientation=horizontal]:h-auto",
                        TAB_GRID_CLASSES[allowedTabs.length] ??
                            "grid-cols-2 sm:grid-cols-5"
                    )}
                >
                    {allowedTabs.map((tab) => {
                        const Icon = tab.icon;
                        const lastInFive =
                            allowedTabs.length === 5 &&
                            tab.value === allowedTabs[allowedTabs.length - 1].value;

                        return (
                            <TabsTrigger
                                key={tab.value}
                                value={tab.value}
                                className={cn(
                                    "flex items-center gap-1.5",
                                    lastInFive && "col-span-2 sm:col-span-1"
                                )}
                            >
                                <Icon className="h-4 w-4" />
                                <span>{tab.label}</span>
                            </TabsTrigger>
                        );
                    })}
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
                <DialogContent
                    className={cn(
                        // Single column so each form owns its own scroll region;
                        // overflow stays inside the dialog instead of leaking to the page.
                        "flex max-h-[92dvh] flex-col gap-0 overflow-hidden rounded-t-3xl sm:max-w-lg",
                        "max-sm:top-auto max-sm:bottom-0 max-sm:left-1/2 max-sm:w-[92vw] max-sm:max-w-[450px] max-sm:-translate-x-1/2 max-sm:translate-y-0 max-sm:rounded-b-none"
                    )}
                >
                    <DialogHeader className="shrink-0 border-b px-4 py-3 sm:px-6">
                        <DialogTitle>
                            New {TAB_TITLES[activeTab]} Request
                        </DialogTitle>
                    </DialogHeader>

                    {activeTab === "items" ? (
                        <ItemRequestForm onSuccess={handleCreated} />
                    ) : (
                        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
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
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default RequestPortal;
