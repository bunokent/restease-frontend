import { useSearchParams } from "react-router-dom";
import { useState } from "react";
import { Package, Briefcase, Plus } from "lucide-react";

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
import MyRequests from "./MyRequests";

type Tab = "items" | "jobs";

const RequestPortal = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = (searchParams.get("tab") as Tab) || "items";

    const [open, setOpen] = useState(false);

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
            <div className="mb-4 flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-bold">My Requests</h1>
                    <p className="text-sm text-muted-foreground">
                        Track and create requests
                    </p>
                </div>
                <Button onClick={() => setOpen(true)}>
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
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="items" className="flex items-center gap-1.5">
                        <Package className="h-4 w-4" />
                        <span>Items</span>
                    </TabsTrigger>
                    <TabsTrigger value="jobs" className="flex items-center gap-1.5">
                        <Briefcase className="h-4 w-4" />
                        <span>Jobs</span>
                    </TabsTrigger>
                </TabsList>
            </Tabs>

            {/* List — keyed by tab so it re-renders per tab */}
            <div className="mt-4">
                <MyRequests
                    key={`${activeTab}-${open ? "closed" : "opened"}`}
                    type={activeTab}
                />
            </div>

            {/* Creation modal */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            New {activeTab === "items" ? "Item" : "Job"} Request
                        </DialogTitle>
                    </DialogHeader>
                    {activeTab === "items" ? (
                        <ItemRequestForm onSuccess={() => setOpen(false)} />
                    ) : (
                        <JobRequestForm onSuccess={() => setOpen(false)} />
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default RequestPortal;