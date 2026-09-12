import { useState } from "react";
import { Briefcase, Package } from "lucide-react";
import { cn } from "@/lib/utils";
import ItemRequests from "./Item/ItemRequests";
import JobRequests from "./Job/JobRequests";

type RequestType = "items" | "jobs";

export default function MyRequests() {
    const [requestType, setRequestType] = useState<RequestType>("items");

    return (
        <div className="space-y-4">
            {/* Toggle between item and job requests */}
            <div className="relative grid grid-cols-2 rounded-full bg-muted p-1">
                {/* Sliding highlight */}
                <div
                    className={cn(
                        "absolute inset-y-1 w-[calc(50%-0.25rem)] rounded-full bg-primary shadow-sm transition-transform duration-200 ease-out",
                        requestType === "items"
                            ? "translate-x-1"
                            : "translate-x-[calc(100%+0.5rem)]"
                    )}
                />

                <button
                    type="button"
                    onClick={() => setRequestType("items")}
                    className={cn(
                        "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-sm font-medium transition-colors",
                        requestType === "items"
                            ? "text-foreground"
                            : "text-muted-foreground"
                    )}
                >
                    <Package className="h-3.5 w-3.5" />
                    Item Requests
                </button>

                <button
                    type="button"
                    onClick={() => setRequestType("jobs")}
                    className={cn(
                        "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-sm font-medium transition-colors",
                        requestType === "jobs"
                            ? "text-foreground"
                            : "text-muted-foreground"
                    )}
                >
                    <Briefcase className="h-3.5 w-3.5" />
                    Job Requests
                </button>
            </div>

            {requestType === "items" ? <ItemRequests /> : <JobRequests />}
        </div>
    );
}