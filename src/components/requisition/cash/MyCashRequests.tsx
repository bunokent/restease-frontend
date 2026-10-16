import { useAuth } from "@/contexts/AuthContext";
import type { CashRequestKind } from "@/types/requisition.type";
import CashRequestList from "./CashRequestList";

interface Props {
    kind: CashRequestKind;
}

/**
 * Renders the authenticated employee's own cash requests inside the
 * requisition portal. Reviewers (admin / property custodian) keep the same
 * "mine" scope here — their review queue lives on the dedicated review page.
 */
export default function MyCashRequests({ kind }: Props) {
    const { user } = useAuth();

    const canReview = ["admin", "property_custodian"].includes(
        user?.active_role ?? ""
    );

    return (
        <CashRequestList
            kind={kind}
            scope="mine"
            canReview={canReview}
            currentUserId={user?.id}
        />
    );
}
