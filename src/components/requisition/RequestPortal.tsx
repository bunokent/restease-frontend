import { useSearchParams } from "react-router-dom";
import { Package, Briefcase, ClipboardList } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import ItemRequestForm from "./Item/ItemRequestForm";
import JobRequestForm from "./Job/JobRequestForm";
import MyRequests from "./MyRequests";

const RequestPortal = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = searchParams.get("tab") || "item";

    const handleTabChange = (value: string) => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set("tab", value);
            return next;
        });
    };

    return (
        <div className="w-full p-4 pb-32">
            <Tabs
                value={activeTab}
                onValueChange={handleTabChange}
                className="space-y-4"
            >
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="item" className="flex items-center gap-1.5">
                        <Package className="h-4 w-4" />
                        <span className="text-xs sm:text-sm">Item</span>
                    </TabsTrigger>
                    <TabsTrigger value="job" className="flex items-center gap-1.5">
                        <Briefcase className="h-4 w-4" />
                        <span className="text-xs sm:text-sm">Job</span>
                    </TabsTrigger>
                    <TabsTrigger value="requests" className="flex items-center gap-1.5">
                        <ClipboardList className="h-4 w-4" />
                        <span className="text-xs sm:text-sm">Mine</span>
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="item">
                    <ItemRequestForm />
                </TabsContent>
                <TabsContent value="job">
                    <JobRequestForm />
                </TabsContent>
                <TabsContent value="requests">
                    <MyRequests />
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default RequestPortal;