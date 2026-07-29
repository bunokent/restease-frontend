import RequestForm from "./RequestForm";
import MyRequests from "./MyRequests";

import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "../ui/tabs";

const RequestPortal = () => {
    return (
        <div className="h-full w-full p-4">
            <Tabs defaultValue="new" className="space-y-4">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="new">
                        New Request
                    </TabsTrigger>

                    <TabsTrigger value="requests">
                        My Requests
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="new">
                    <RequestForm />
                </TabsContent>

                <TabsContent value="requests">
                    <MyRequests />
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default RequestPortal;