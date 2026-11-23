import { useEffect, useState } from "react"
import { Loader2, PackageSearch } from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { extractApiError } from "@/lib/apiError"
import { clientService } from "@/services/client.service"
import type { ServicePackage } from "@/types/plan.type.ts"
import ClientPreOrderForm from "@/components/pre_registration/ClientPreOrderForm"

interface ClientPreOrderDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    /** The package from the clicked card — the pre-order is always for this one. */
    initialPackageId: number
}

/**
 * Client-only pre-order surface. The package is fixed by the card the client
 * clicked, so there is no package picker; the existing form (and its
 * validation/submission path) is reused for the payment terms.
 */
export function ClientPreOrderDialog({
    open,
    onOpenChange,
    initialPackageId,
}: ClientPreOrderDialogProps) {
    const [servicePackage, setServicePackage] = useState<ServicePackage | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0)

    useEffect(() => {
        if (!open) return

        let cancelled = false
        const load = async () => {
            setLoading(true)
            setError(null)
            setServicePackage(null)
            try {
                const list = await clientService.getAvailablePackages()
                const found =
                    list.find(
                        (item) => item.id === initialPackageId && item.status === "active"
                    ) ?? null
                if (!cancelled) setServicePackage(found)
            } catch (err) {
                if (!cancelled) {
                    setError(extractApiError(err, "Failed to load the service package"))
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        load()
        return () => {
            cancelled = true
        }
    }, [open, initialPackageId, reloadKey])

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto p-4 sm:p-5">
                <DialogHeader className="text-left mb-4">
                    <DialogTitle>Pre-order a service package</DialogTitle>
                    <DialogDescription>
                        {servicePackage ? `Pre-ordering ${servicePackage.name}. ` : ""}
                        Choose your payment terms below. Our staff will review the request
                        before it is added to your account.
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                        <Loader2 className="h-5 w-5 animate-spin" /> Loading package...
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/5 py-10 text-center">
                        <p className="text-sm text-destructive">{error}</p>
                        <Button
                            variant="outline"
                            onClick={() => setReloadKey((key) => key + 1)}
                        >
                            Try again
                        </Button>
                    </div>
                ) : !servicePackage ? (
                    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-10 text-center">
                        <PackageSearch className="h-8 w-8 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">
                            This package is no longer available.
                        </p>
                        <Button variant="outline" onClick={() => onOpenChange(false)}>
                            Close
                        </Button>
                    </div>
                ) : (
                    <ClientPreOrderForm
                        key={`${open}-${servicePackage.id}-${reloadKey}`}
                        servicePackage={servicePackage}
                    />
                )}
            </DialogContent>
        </Dialog>
    )
}
