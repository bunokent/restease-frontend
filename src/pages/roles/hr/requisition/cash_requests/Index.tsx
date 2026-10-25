import AdminCashRequestsPanel from "@/components/requisition/cash/admin/AdminCashRequestsPanel";

/**
 * HR processing workspace for cash advances. HR personnel may only process
 * advance requests; disbursement and reimbursement stay admin-only.
 */
export default function HRCashRequestsIndex() {
    return (
        <AdminCashRequestsPanel
            allowedKinds={["advance"]}
            basePath="/hr/cash-requests"
        />
    );
}
