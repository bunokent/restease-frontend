import { useSearchParams } from "react-router-dom";
import ItemRequestForm from "./ItemRequestForm";
import MyRequests from "./MyRequests";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import JobRequestForm from "./JobRequestForm";

const RequestPortal = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = searchParams.get("tab") || "item";

    const handleTabChange = (value: string) => {
        setSearchParams({ tab: value });
    };

    return (
        <div className="h-full w-full p-4">
            <Tabs 
                defaultValue="item" 
                value={activeTab}
                onValueChange={handleTabChange}
                className="space-y-4"
            >
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="item">
                        Item Request
                    </TabsTrigger>

                    <TabsTrigger value="job">
                        Job Request
                    </TabsTrigger>

                    <TabsTrigger value="requests">
                        My Requests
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