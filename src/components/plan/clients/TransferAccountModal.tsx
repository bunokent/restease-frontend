import { useState } from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Heart, Loader2, UserCheck, Users } from "lucide-react"
import { toast } from "sonner"
import type { Beneficiary, Client, ClientPackage, ClientPackageDetail } from "@/types/plan.type"

interface Props {
    open: boolean
    onClose: () => void
    client: Client | null
    /** Called with the chosen beneficiary id */
    onTransfer: (beneficiaryId: number) => Promise<void> | void
    submitting?: boolean
}

/** Collect all ACTIVE beneficiaries across the client's packages */
const collectActiveBeneficiaries = (client: Client | null): Beneficiary[] => {
    if (!client) return []
    const c = client as Client & { packages?: ClientPackage[] }
    const out: Beneficiary[] = []

    for (const pkg of c.packages ?? []) {
        for (const detail of pkg.details ?? []) {
            const b = (detail as ClientPackageDetail).beneficiary
            if (b && b.status === "active") out.push(b)
        }
    }
    return out
}

const getInitials = (name: string) =>
    name
        .split(/[\s,]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0])
        .join("")
        .toUpperCase() || "BN"

const TransferAccountModal = ({
    open,
    onClose,
    client,
    onTransfer,
    submitting = false,
}: Props) => {
    const [selectedId, setSelectedId] = useState<number | null>(null)

    const beneficiaries = collectActiveBeneficiaries(client)

    const handleConfirm = async () => {
        if (!selectedId) {
            toast.error("Please select a beneficiary")
            return
        }
        await onTransfer(selectedId)
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(o) => {
                if (!o && !submitting) {
                    setSelectedId(null)
                    onClose()
                }
            }}
        >
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Transfer Account
                    </DialogTitle>
                    <DialogDescription>
                        The plan holder is deceased. Select a beneficiary to take over this account.
                    </DialogDescription>
                </DialogHeader>

                <div className="max-h-[50vh] overflow-y-auto py-2">
                    {beneficiaries.length === 0 ? (
                        <div className="rounded-md border border-dashed p-6 text-center">
                            <Heart className="mx-auto mb-2 h-5 w-5 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                                No active beneficiaries available to transfer this account.
                            </p>
                        </div>
                    ) : (
                        <ul className="space-y-2">
                            {beneficiaries.map((b) => {
                                const isSelected = selectedId === b.id
                                return (
                                    <li key={b.id}>
                                        <button
                                            type="button"
                                            disabled={submitting}
                                            onClick={() => setSelectedId(b.id)}
                                            className={
                                                "group flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors disabled:opacity-60 " +
                                                (isSelected
                                                    ? "border-primary bg-primary/5"
                                                    : "border-border hover:border-primary/40 hover:bg-muted/40")
                                            }
                                        >
                                            <Avatar className="h-10 w-10 shrink-0">
                                                <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                                                    {getInitials(b.name)}
                                                </AvatarFallback>
                                            </Avatar>

                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium">
                                                    {b.name}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {b.beneficiary_relationship}
                                                    {b.beneficiary_birthdate &&
                                                        ` • born ${b.beneficiary_birthdate}`}
                                                </p>
                                            </div>

                                            {isSelected ? (
                                                <Badge variant="default" className="shrink-0 gap-1">
                                                    <UserCheck className="h-3 w-3" />
                                                    Selected
                                                </Badge>
                                            ) : (
                                                <UserCheck className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-60" />
                                            )}
                                        </button>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </div>

                <DialogFooter className="gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={submitting}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={handleConfirm}
                        disabled={submitting || !selectedId}
                    >
                        {submitting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Transferring…
                            </>
                        ) : (
                            "Confirm Transfer"
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default TransferAccountModal