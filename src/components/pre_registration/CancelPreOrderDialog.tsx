import { useState } from "react"
import { AlertCircle, Loader2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { extractApiError } from "@/lib/apiError"
import type { PreRegistration } from "@/types/pre-registration.type"

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    preOrder: PreRegistration | null
    busy: boolean
    onConfirm: (reason: string) => Promise<void> | void
}

/** Client-side cancellation: a reason is required before the request is sent. */
export default function CancelPreOrderDialog({
    open,
    onOpenChange,
    preOrder,
    busy,
    onConfirm,
}: Props) {
    const [reason, setReason] = useState("")
    const [error, setError] = useState<string | null>(null)

    const submit = async () => {
        const trimmed = reason.trim()
        if (!trimmed) {
            setError("Please enter a reason for cancelling this pre-order.")
            return
        }

        setError(null)
        try {
            await onConfirm(trimmed)
        } catch (err) {
            setError(extractApiError(err, "Failed to cancel pre-order"))
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (busy) return
                if (!nextOpen) {
                    setReason("")
                    setError(null)
                }
                onOpenChange(nextOpen)
            }}
        >
            <DialogContent className="max-w-md!">
                <DialogHeader>
                    <DialogTitle>Cancel pre-order</DialogTitle>
                    <DialogDescription>
                        {preOrder?.service_package?.name
                            ? `Tell us why you are cancelling your ${preOrder.service_package.name} pre-order.`
                            : "Tell us why you are cancelling this pre-order."}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-2 py-2">
                    <Label htmlFor="pre-order-cancel-reason">
                        Reason for cancellation <span className="text-destructive">*</span>
                    </Label>
                    <Textarea
                        id="pre-order-cancel-reason"
                        value={reason}
                        onChange={(event) => {
                            setReason(event.target.value)
                            setError(null)
                        }}
                        placeholder="e.g. I no longer need this package"
                        rows={4}
                        maxLength={1000}
                        disabled={busy}
                        aria-invalid={Boolean(error)}
                    />
                    <p className="text-xs text-muted-foreground">
                        Our admin and frontdesk staff will see this reason with the cancelled pre-order.
                    </p>
                </div>

                {error && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                <DialogFooter className="gap-2">
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={busy}
                    >
                        Keep pre-order
                    </Button>
                    <Button variant="destructive" onClick={submit} disabled={busy}>
                        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Cancel pre-order
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
