import { useAuth } from "@/contexts/AuthContext";
import type { CashRequestKind } from "@/types/requisition.type";
import CashRequestList from "./CashRequestList";

interface Props {
    kind: CashRequestKind;
}

/**
 * Renders the signed-in employee's own cash requests inside the requisition
 * portal. Only the owner can see their requests here; processing (approve /
 * reject / release) lives exclusively on the admin cash requests page.
 */
export default function MyCashRequests({ kind }: Props) {
    const { user } = useAuth();

    return <CashRequestList kind={kind} currentUserId={user?.id} />;
}
