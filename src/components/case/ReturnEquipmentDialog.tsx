import * as React from "react"
import { toast } from "sonner"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { AlertTriangle, Loader2, PackageCheck } from "lucide-react"
import type {
    DelivererOption,
    FuneralCaseEquipmentDispatch,
} from "@/types/case.type"
import { returnEquipment, fetchDeliverers } from "@/services/case.service"
import { extractApiError } from "@/lib/apiError"

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    funeralCaseId: string
    dispatch: FuneralCaseEquipmentDispatch | null
    onReturned: (dispatches: FuneralCaseEquipmentDispatch[]) => void
}

/** Coerce a text field to a non-negative number (empty / invalid → 0). */
const toAmount = (value: string): number => {
    const parsed = Number(value)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

const ReturnEquipmentDialog = ({
    open,
    onOpenChange,
    funeralCaseId,
    dispatch,
    onReturned,
}: Props) => {
    const outstanding = dispatch?.outstanding_quantity ?? 0
    const unit = dispatch?.unit ?? "unit(s)"

    const [good, setGood] = React.useState("0")
    const [damaged, setDamaged] = React.useState("0")
    const [lost, setLost] = React.useState("0")
    const [notes, setNotes] = React.useState("")
    const [error, setError] = React.useState<string | null>(null)
    const [submitting, setSubmitting] = React.useState(false)

    const [deliverers, setDeliverers] = React.useState<DelivererOption[]>([])
    const [deliverersLoading, setDeliverersLoading] = React.useState(false)
    const [selectedReturnerId, setSelectedReturnerId] = React.useState("")

    /* Default to a full good-condition return on every open. */
    React.useEffect(() => {
        if (!open) return
        setGood(String(outstanding))
        setDamaged("0")
        setLost("0")
        setNotes("")
        setError(null)
        setSubmitting(false)
        setDeliverers([])
        setDeliverersLoading(true)
        setSelectedReturnerId(dispatch?.dispatcher?.id ?? "")

        let cancelled = false

        fetchDeliverers()
            .then((data) => {
                if (!cancelled) setDeliverers(data)
            })
            .catch(() => {
                if (!cancelled) {
                    setDeliverers([])
                }
            })
            .finally(() => {
                if (!cancelled) setDeliverersLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [open, outstanding, dispatch?.dispatcher?.id])

    const goodAmount = toAmount(good)
    const damagedAmount = toAmount(damaged)
    const lostAmount = toAmount(lost)
    const accounted = goodAmount + damagedAmount + lostAmount
    const remaining = Math.max(0, outstanding - accounted)
    const hasDamageOrLoss = damagedAmount + lostAmount > 0

    const validate = (): string | null => {
        if (accounted <= 0) {
            return "Enter how many were returned, damaged, or lost."
        }
        if (accounted > outstanding) {
            return `You can only account for up to ${outstanding} ${unit}.`
        }
        if (hasDamageOrLoss && !notes.trim()) {
            return "Add a short note explaining the damage or loss."
        }
        return null
    }

    const handleSubmit = async () => {
        if (submitting || !dispatch) return

        const validationError = validate()
        if (validationError) {
            setError(validationError)
            return
        }

        setError(null)

        if (!selectedReturnerId) {
            setError("Select who returned the items.")
            return
        }

        try {
            setSubmitting(true)
            const dispatches = await returnEquipment(funeralCaseId, {
                returns: [
                    {
                        dispatch_id: dispatch.id,
                        quantity: goodAmount,
                        quantity_damaged: damagedAmount,
                        quantity_lost: lostAmount,
                        notes: notes.trim() || null,
                        returned_by: selectedReturnerId,
                    },
                ],
            })
            toast.success("Equipment return recorded successfully.")
            onReturned(dispatches)
            onOpenChange(false)
        } catch (error) {
            const message = extractApiError(
                error,
                "Failed to record equipment return.",
            )
            setError(message)
            toast.error(message)
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => !submitting && onOpenChange(next)}
        >
            <DialogContent className="max-w-lg! gap-0 overflow-hidden p-0">
                <DialogHeader className="space-y-3 border-b bg-muted/30 px-6 py-5">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            <PackageCheck className="h-5 w-5" />
                        </div>

                        <div className="space-y-1">
                            <DialogTitle className="text-base font-semibold">
                                Record Equipment Return
                            </DialogTitle>
                            <DialogDescription className="text-sm leading-relaxed">
                                Return units of{" "}
                                <span className="font-medium text-foreground">
                                    {dispatch?.item_name ?? "this equipment"}
                                </span>
                                . Only good-condition units go back to
                                inventory.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="space-y-5 px-6 py-5">
                    <dl className="grid grid-cols-3 gap-2 rounded-lg border bg-muted/20 p-3 text-center sm:grid-cols-5">
                        <SummaryStat
                            label="Dispatched"
                            value={dispatch?.quantity ?? 0}
                        />
                        <SummaryStat
                            label="Returned"
                            value={dispatch?.quantity_returned ?? 0}
                        />
                        <SummaryStat
                            label="Damaged"
                            value={dispatch?.quantity_damaged ?? 0}
                        />
                        <SummaryStat
                            label="Lost"
                            value={dispatch?.quantity_lost ?? 0}
                        />
                        <SummaryStat
                            label="Outstanding"
                            value={outstanding}
                            highlight
                        />
                    </dl>

                    {/* Returned by */}
                    <div className="space-y-2">
                        <Label htmlFor="return-returned-by">Returned by</Label>
                        <Select
                            id="return-returned-by"
                            onValueChange={(value) => {
                                setSelectedReturnerId(value ?? "")
                                setError(null)
                            }}
                            defaultValue={selectedReturnerId || undefined}
                            disabled={submitting || deliverersLoading}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select who returned the items">
                                    {(() => {
                                        const d = (deliverers ?? []).find(
                                            (del) => del.id === selectedReturnerId,
                                        )
                                        return d
                                            ? `${d.name}${
                                                  d.role ? ` (${d.role})` : ""
                                              }`
                                            : "Select who returned the items"
                                    })()}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {(deliverers ?? []).length === 0 ||
                                deliverersLoading ? (
                                    <SelectItem disabled>
                                        {deliverersLoading
                                            ? "Loading…"
                                            : "No delivery staff available"}
                                    </SelectItem>
                                ) : (
                                    (deliverers ?? []).map((d) => (
                                        <SelectItem key={d.id} value={d.id}>
                                            {d.name}
                                            {d.role ? ` (${d.role})` : ""}
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label>Units in this return</Label>
                            <button
                                type="button"
                                className="text-xs font-medium text-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                                onClick={() => {
                                    setGood(String(outstanding))
                                    setDamaged("0")
                                    setLost("0")
                                    setNotes("")
                                    setError(null)
                                }}
                                disabled={submitting || outstanding <= 0}
                            >
                                All good ({outstanding})
                            </button>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                            <QuantityField
                                id="return-good"
                                label="Good"
                                value={good}
                                disabled={submitting}
                                onChange={(value) => {
                                    setGood(value)
                                    setError(null)
                                }}
                            />
                            <QuantityField
                                id="return-damaged"
                                label="Damaged"
                                value={damaged}
                                disabled={submitting}
                                onChange={(value) => {
                                    setDamaged(value)
                                    setError(null)
                                }}
                            />
                            <QuantityField
                                id="return-lost"
                                label="Lost"
                                value={lost}
                                disabled={submitting}
                                onChange={(value) => {
                                    setLost(value)
                                    setError(null)
                                }}
                            />
                        </div>

                        <p className="text-xs text-muted-foreground">
                            {accounted > outstanding ? (
                                <span className="text-destructive">
                                    That is {accounted - outstanding} more than
                                    what is outstanding.
                                </span>
                            ) : (
                                <>
                                    {accounted} of {outstanding} {unit}{" "}
                                    accounted for ·{" "}
                                    <span className="font-medium text-foreground">
                                        {remaining}
                                    </span>{" "}
                                    would remain outstanding.
                                </>
                            )}
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="return-notes">
                            Notes
                            {hasDamageOrLoss ? (
                                <span className="ml-1 text-destructive">*</span>
                            ) : (
                                <span className="ml-1 text-muted-foreground">
                                    (optional)
                                </span>
                            )}
                        </Label>
                        <Textarea
                            id="return-notes"
                            rows={2}
                            value={notes}
                            disabled={submitting}
                            placeholder={
                                hasDamageOrLoss
                                    ? "Describe what happened to the damaged / lost units…"
                                    : "Anything worth noting about this return…"
                            }
                            onChange={(event) => {
                                setNotes(event.target.value)
                                setError(null)
                            }}
                        />
                    </div>

                    {hasDamageOrLoss && (
                        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-700 dark:text-amber-400">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>
                                Damaged and lost units are written off — they
                                will not return to stock and are logged for the
                                admin.
                            </span>
                        </div>
                    )}

                    {error && (
                        <p className="text-sm text-destructive">{error}</p>
                    )}
                </div>

                <DialogFooter className="gap-2 border-t bg-muted/30 px-6 py-4">
                    <Button
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        disabled={submitting}
                    >
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={submitting}>
                        {submitting ? (
                            <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Recording…
                            </>
                        ) : (
                            <>
                                <PackageCheck className="h-3.5 w-3.5" />
                                Record Return
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const SummaryStat = ({
    label,
    value,
    highlight = false,
}: {
    label: string
    value: number
    highlight?: boolean
}) => (
    <div>
        <dt className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
            {label}
        </dt>
        <dd
            className={
                highlight
                    ? "text-lg font-semibold text-primary"
                    : "text-lg font-semibold"
            }
        >
            {value}
        </dd>
    </div>
)

const QuantityField = ({
    id,
    label,
    value,
    disabled,
    onChange,
}: {
    id: string
    label: string
    value: string
    disabled: boolean
    onChange: (value: string) => void
}) => (
    <div className="space-y-1.5">
        <Label
            htmlFor={id}
            className="text-xs text-muted-foreground"
        >
            {label}
        </Label>
        <Input
            id={id}
            type="number"
            min="0"
            value={value}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value)}
            className="text-center"
        />
    </div>
)

export default ReturnEquipmentDialog
