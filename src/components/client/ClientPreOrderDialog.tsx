import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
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
    /** Preselected package, e.g. the card that was clicked. */
    initialPackageId?: number | null
}

/**
 * Client-only pre-order surface. Reuses the same form (and therefore the same
 * validation/submission path) as the public pre-registration page, but lives
 * inside the client portal so clients never have to visit the landing page.
 */
export function ClientPreOrderDialog({
    open,
    onOpenChange,
    initialPackageId,
}: ClientPreOrderDialogProps) {
    const [packages, setPackages] = useState<ServicePackage[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0)

    useEffect(() => {
        if (!open) return

        let cancelled = false
        const load = async () => {
            setLoading(true)
            setError(null)
            try {
                const list = await clientService.getAvailablePackages()
                if (!cancelled) setPackages(list.filter((item) => item.status === "active"))
            } catch (err) {
                if (!cancelled) {
                    setError(extractApiError(err, "Failed to load service packages"))
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        load()
        return () => {
            cancelled = true
        }
    }, [open, reloadKey])

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto p-4 sm:p-5">
                <DialogHeader className="text-left mb-4">
                </DialogHeader>

                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                        <Loader2 className="h-5 w-5 animate-spin" /> Loading packages...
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
                ) : (
                    <ClientPreOrderForm
                        key={`${open}-${initialPackageId ?? "none"}-${reloadKey}`}
                        packages={packages}
                        initialPackageId={
                            initialPackageId != null ? String(initialPackageId) : undefined
                        }
                    />
                )}
            </DialogContent>
        </Dialog>
    )
}
