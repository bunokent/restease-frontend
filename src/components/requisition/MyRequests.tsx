import ItemRequests from "./Item/ItemRequests";
import JobRequests from "./Job/JobRequests";
import MyCashRequests from "./cash/MyCashRequests";

export type MyRequestsTab =
    | "items"
    | "jobs"
    | "disbursements"
    | "reimbursements"
    | "advances";

interface Props {
    type: MyRequestsTab;
}

export default function MyRequests({ type }: Props) {
    if (type === "items") return <ItemRequests />;
    if (type === "jobs") return <JobRequests />;

    return (
        <MyCashRequests
            kind={
                type === "disbursements"
                    ? "disbursement"
                    : type === "advances"
                      ? "advance"
                      : "reimbursement"
            }
        />
    );
}
