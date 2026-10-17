import AdminJobRequestTable from "./AdminJobRequestTable";

/**
 * Admin-only processing workspace for employee job requests. Pending requests
 * can be approved or disapproved, and approved requests can be fulfilled
 * (recording the cost and service provider) which marks them completed.
 */
export default function AdminJobRequestsPanel() {
    return (
        <div className="mx-auto w-full max-w-6xl space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">
                    Job Requests
                </h1>
                <p className="text-sm text-muted-foreground">
                    Review, approve, or disapprove employee job requests, and
                    record fulfillment once the work is done.
                </p>
            </div>

            <AdminJobRequestTable />
        </div>
    );
}
