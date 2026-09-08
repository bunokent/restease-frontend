// MyRequests.tsx
import { useState, useEffect } from "react";
import { Briefcase, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import ItemRequests from "./ItemRequests";
import JobRequests from "./JobRequests";
import { useSearchParams } from "react-router-dom";

type RequestType = "items" | "jobs";

export default function MyRequests() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [requestType, setRequestType] = useState<RequestType>("items");

    // Initialize from URL params on mount
    useEffect(() => {
        const type = searchParams.get("type") as RequestType;
        if (type === "items" || type === "jobs") {
            setRequestType(type);
        }
    }, [searchParams]);

    const handleTabChange = (type: RequestType) => {
        setRequestType(type);
        // Clear requestId when switching tabs
        const params: { tab: string; type: string; requestId?: string } = { 
            tab: "requests", 
            type 
        };
        
        // Keep requestId if switching between tabs? Usually you'd clear it
        // But if you want to keep it, uncomment the line below
        // const currentRequestId = searchParams.get("requestId");
        // if (currentRequestId) params.requestId = currentRequestId;
        
        setSearchParams(params);
    };

    return (
        <div className="space-y-4">
            {/* Tab Navigation */}
            <div className="flex gap-2 overflow-x-auto pb-1">
                <Button
                    size="sm"
                    variant={requestType === "items" ? "default" : "outline"}
                    onClick={() => handleTabChange("items")}
                    className="whitespace-nowrap capitalize flex items-center gap-2"
                >
                    <Package className="h-4 w-4" />
                    Item Requests
                </Button>
                
                <Button
                    size="sm"
                    variant={requestType === "jobs" ? "default" : "outline"}
                    onClick={() => handleTabChange("jobs")}
                    className="whitespace-nowrap capitalize flex items-center gap-2"
                >
                    <Briefcase className="h-4 w-4" />
                    Job Requests
                </Button>
            </div>

            {/* Content */}
            {requestType === "items" ? <ItemRequests /> : <JobRequests />}
        </div>
    );
}