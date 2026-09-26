import * as React from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import {
    Loader2,
    CheckCircle2,
    AlertTriangle,
    Banknote,
    Smartphone,
    Building2,
    CreditCard,
    FileCheck2,
    type LucideIcon,
} from "lucide-react"

export type PaymentMethod =
    | "cash"
    | "gcash"
    | "bank_transfer"
    | "card"
    | "check"

const PAYMENT_METHODS: {
    value: PaymentMethod
    label: string
    icon: LucideIcon
}[] = [
    { value: "cash", label: "Cash", icon: Banknote },
    { value: "gcash", label: "GCash", icon: Smartphone },
    { value: "bank_transfer", label: "Bank Transfer", icon: Building2 },
    { value: "card", label: "Card", icon: CreditCard },
    { value: "check", label: "Check", icon: FileCheck2 },
]

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    caseNumber?: string | null
    loading?: boolean
    onConfirm: (payload: {
        payment_method: PaymentMethod
        notes: string | null
    }) => void
}

const ApproveCaseDialog = ({
    open,
    onOpenChange,
    caseNumber,
    loading = false,
    onConfirm,
}: Props) => {
    const [note, setNote] = React.useState("")
    const [paymentMethod, setPaymentMethod] =
        React.useState<PaymentMethod>("cash")

    React.useEffect(() => {
        if (open) {
            setNote("")
            setPaymentMethod("cash")
        }
    }, [open])

    const handleConfirm = () => {
        if (loading) return
        onConfirm({
            payment_method: paymentMethod,
            notes: note.trim() || null,
        })
    }

    // Keyboard shortcut: ⌘/Ctrl + Enter to confirm
    React.useEffect(() => {
        if (!open) return
        const handler = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault()
                handleConfirm()
            }
        }
        window.addEventListener("keydown", handler)
        return () => window.removeEventListener("keydown", handler)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, note, paymentMethod, loading])

    return (
        <Dialog open={open} onOpenChange={(o) => !loading && onOpenChange(o)}>
            <DialogContent className="max-w-lg! gap-0 p-0 overflow-hidden">
                <DialogHeader className="space-y-3 border-b bg-muted/30 px-6 py-5">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                            <CheckCircle2 className="h-5 w-5" />
                        </div>
                        <div className="space-y-1">
                            <DialogTitle className="text-base font-semibold">
                                Approve Funeral Case
                            </DialogTitle>
                            <DialogDescription className="text-sm leading-relaxed">
                                {caseNumber ? (
                                    <>
                                        Approving{" "}
                                        <span className="font-medium text-foreground">
                                            {caseNumber}
                                        </span>{" "}
                                        will record a full payment and mark the
                                        package ready for use.
                                    </>
                                ) : (
                                    "Approving this case will record a full payment and mark the package ready for use."
                                )}
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="space-y-5 px-6 py-5">
                    {/* Warning */}
                    <div
                        role="alert"
                        className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
                    >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                            This is a state change. Once approved, further edits
                            will be locked. Verify the details before
                            continuing.
                        </span>
                    </div>

                    {/* Payment method — chip grid */}
                    <div className="space-y-2">
                        <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Payment Method
                        </Label>
                        <div
                            role="radiogroup"
                            aria-label="Payment method"
                            className="grid grid-cols-2 gap-2 sm:grid-cols-3"
                        >
                            {PAYMENT_METHODS.map((m) => {
                                const Icon = m.icon
                                const selected = paymentMethod === m.value
                                return (
                                    <button
                                        key={m.value}
                                        type="button"
                                        role="radio"
                                        aria-checked={selected}
                                        disabled={loading}
                                        onClick={() =>
                                            setPaymentMethod(m.value)
                                        }
                                        className={cn(
                                            "group flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-all",
                                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                                            "disabled:cursor-not-allowed disabled:opacity-60",
                                            selected
                                                ? "border-primary bg-primary/5 text-foreground shadow-sm ring-1 ring-primary/20"
                                                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-accent/50 hover:text-foreground",
                                        )}
                                    >
                                        <Icon
                                            className={cn(
                                                "h-4 w-4 shrink-0 transition-colors",
                                                selected
                                                    ? "text-primary"
                                                    : "text-muted-foreground group-hover:text-foreground",
                                            )}
                                        />
                                        <span className="truncate font-medium">
                                            {m.label}
                                        </span>
                                        {selected && (
                                            <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-primary" />
                                        )}
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label
                                htmlFor="approve-note"
                                className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
                            >
                                Note{" "}
                                <span className="font-normal normal-case text-muted-foreground/70">
                                    (optional)
                                </span>
                            </Label>
                            <span className="text-[11px] tabular-nums text-muted-foreground/70">
                                {note.length}/500
                            </span>
                        </div>
                        <Textarea
                            id="approve-note"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Add context for this approval…"
                            rows={3}
                            maxLength={500}
                            disabled={loading}
                            className="resize-none"
                        />
                    </div>
                </div>

                <DialogFooter className="flex-row items-center justify-between gap-2 border-t bg-muted/30 px-6 py-4 sm:justify-between">
                    <p className="hidden text-[11px] text-muted-foreground sm:block">
                        Press{" "}
                        <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono text-[10px]">
                            ⌘
                        </kbd>{" "}
                        +{" "}
                        <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono text-[10px]">
                            ↵
                        </kbd>{" "}
                        to confirm
                    </p>
                    <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => onOpenChange(false)}
                            disabled={loading}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={handleConfirm}
                            disabled={loading}
                            className="gap-1.5 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 focus-visible:ring-emerald-600"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    Approving…
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Confirm Approval
                                </>
                            )}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default ApproveCaseDialog