import ItemRequests from "./Item/ItemRequests";
import JobRequests from "./Job/JobRequests";

interface Props {
    type: "items" | "jobs";
}

export default function MyRequests({ type }: Props) {
    return (
        <div>
            {type === "items" ? <ItemRequests /> : <JobRequests />}
        </div>
    );
}