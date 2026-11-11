import * as React from "react"
import { toast } from "sonner"
import {
    CheckCircle2,
    Loader2,
    Plus,
    ReceiptText,
    RefreshCw,
    Trash2,
    Undo2,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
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
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogMedia,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { extractApiError } from "@/lib/apiError"
import {
    createAdditionalExpense,
    deleteAdditionalExpense,
    fetchAdditionalExpenses,
    updateAdditionalExpense,
} from "@/services/case.service"
import type { AdditionalExpense } from "@/types/case.type"

/* ============================================================
 * HELPERS
 * ============================================================ */

const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
        minimumFractionDigits: 2,
    }).format(value)

const formatDate = (value?: string | null) => {
    if (!value) return "—"
    const d = new Date(value)
    if (isNaN(d.getTime())) return value
    return d.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    })
}

/* ============================================================
 * CARD
 * ============================================================ */

interface Props {
    caseId: string
    /**
     * Reports the current expense list whenever it loads or changes, so a
     * parent can react (e.g. the cremation-expense gate on the approve
     * dialog) without fetching a second time.
     */
    onExpensesChange?: (expenses: AdditionalExpense[]) => void
}

/**
 * Extra charges recorded on a case (beyond the service package) and whether
 * each one has been paid. Fetches its own data so the case page does not
 * have to carry it.
 */
const AdditionalExpensesCard = ({ caseId, onExpensesChange }: Props) => {
    const [expenses, setExpenses] = React.useState<AdditionalExpense[]>([])
    const [loading, setLoading] = React.useState(true)
    const [loadError, setLoadError] = React.useState<string | null>(null)
    const [reloadKey, setReloadKey] = React.useState(0)
    /** The expense whose paid/unpaid toggle or delete is in flight. */
    const [busyId, setBusyId] = React.useState<string | null>(null)
    const [deleteTarget, setDeleteTarget] =
        React.useState<AdditionalExpense | null>(null)

    // Latest callback ref — lets the card report changes without adding the
    // callback to the fetch effect's dependencies (which would re-fetch on
    // every parent re-render with an inline function).
    const onExpensesChangeRef = React.useRef(onExpensesChange)
    React.useEffect(() => {
        onExpensesChangeRef.current = onExpensesChange
    })

    /** Update the list and notify the parent in one step. */
    const applyExpenses = (next: AdditionalExpense[]) => {
        setExpenses(next)
        onExpensesChangeRef.current?.(next)
    }

    // Add-expense form
    const [addOpen, setAddOpen] = React.useState(false)
    const [name, setName] = React.useState("")
    const [amount, setAmount] = React.useState("")
    const [description, setDescription] = React.useState("")
    const [type, setType] = React.useState<"cremation" | "other">("other")
    const [formError, setFormError] = React.useState<string | null>(null)
    const [submitting, setSubmitting] = React.useState(false)

    React.useEffect(() => {
        let cancelled = false

        fetchAdditionalExpenses(caseId)
            .then((data) => {
                if (cancelled) return
                setExpenses(data)
                onExpensesChangeRef.current?.(data)
                setLoadError(null)
            })
            .catch((error) => {
                if (!cancelled) {
                    setLoadError(
                        extractApiError(error, "Failed to load additional expenses")
                    )
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [caseId, reloadKey])

    const retry = () => {
        setLoading(true)
        setLoadError(null)
        setReloadKey((key) => key + 1)
    }

    const openAdd = () => {
        setName("")
        setAmount("")
        setDescription("")
        setFormError(null)
        setAddOpen(true)
    }

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault()

        const parsedAmount = Number(amount)
        if (!name.trim()) {
            setFormError("Expense name is required.")
            return
        }
        if (!amount.trim() || isNaN(parsedAmount) || parsedAmount < 0) {
            setFormError("Enter a valid amount (0 or more).")
            return
        }

        setSubmitting(true)
        setFormError(null)

        try {
            const created = await createAdditionalExpense(caseId, {
                name: name.trim(),
                amount: parsedAmount,
                description: description.trim() || null,
                type,
            })
            applyExpenses([...expenses, created])
            toast.success("Additional expense recorded.")
            setAddOpen(false)
        } catch (error) {
            setFormError(
                extractApiError(error, "Failed to record additional expense")
            )
        } finally {
            setSubmitting(false)
        }
    }

    const handleToggleStatus = async (expense: AdditionalExpense) => {
        const nextStatus = expense.status === "paid" ? "unpaid" : "paid"

        setBusyId(expense.id)
        try {
            const updated = await updateAdditionalExpense(caseId, expense.id, {
                status: nextStatus,
            })
            applyExpenses(
                expenses.map((item) => (item.id === updated.id ? updated : item))
            )
            toast.success(
                nextStatus === "paid" ? "Marked as paid." : "Marked as unpaid."
            )
        } catch (error) {
            toast.error(extractApiError(error, "Failed to update expense"))
        } finally {
            setBusyId(null)
        }
    }

    const handleDelete = async () => {
        if (!deleteTarget) return

        const target = deleteTarget
        setDeleteTarget(null)
        setBusyId(target.id)

        try {
            await deleteAdditionalExpense(caseId, target.id)
            applyExpenses(expenses.filter((item) => item.id !== target.id))
            toast.success("Expense removed.")
        } catch (error) {
            toast.error(extractApiError(error, "Failed to remove expense"))
        } finally {
            setBusyId(null)
        }
    }

    const total = expenses.reduce((sum, expense) => sum + expense.amount, 0)
    const unpaidTotal = expenses.reduce(
        (sum, expense) => sum + (expense.status === "unpaid" ? expense.amount : 0),
        0
    )

    const expenseTypeItems = [
        { label: "Cremation (third-party provider)", value: "cremation" },
        { label: "Other", value: "other" },
    ]

    return (
        <section className="space-y-3">
            {/* ---------- Section header ---------- */}
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                        <ReceiptText className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <h3 className="text-sm font-semibold tracking-tight">
                        Additional Expenses
                    </h3>
                </div>
                <Button
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1.5"
                    onClick={openAdd}
                >
                    <Plus className="h-3.5 w-3.5" />
                    Add Expense
                </Button>
            </div>

            {/* ---------- Body ---------- */}
            {loading ? (
                <div className="flex items-center justify-center rounded-lg border bg-card px-4 py-10 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                </div>
            ) : loadError ? (
                <div className="flex flex-col items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-8 text-center">
                    <p className="text-sm text-destructive">{loadError}</p>
                    <Button
                        size="sm"
                        variant="outline"
                        className="h-8 gap-1.5"
                        onClick={retry}
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry
                    </Button>
                </div>
            ) : expenses.length === 0 ? (
                <div className="rounded-lg border border-dashed px-4 py-8 text-center">
                    <p className="text-sm font-medium">No additional expenses yet</p>
                    <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
                        Record extra charges such as upgrades or added services,
                        then track whether the client has paid them.
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {/* Totals */}
                    <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
                        <div className="rounded-lg border bg-card p-3">
                            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                Total
                            </p>
                            <p className="mt-1 text-sm font-semibold tabular-nums">
                                {formatCurrency(total)}
                            </p>
                        </div>
                        <div className="rounded-lg border bg-card p-3">
                            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                Unpaid
                            </p>
                            <p
                                className={cn(
                                    "mt-1 text-sm font-semibold tabular-nums",
                                    unpaidTotal > 0
                                        ? "text-amber-600 dark:text-amber-500"
                                        : "text-emerald-600 dark:text-emerald-500"
                                )}
                            >
                                {formatCurrency(unpaidTotal)}
                            </p>
                        </div>
                    </div>

                    {/* List */}
                    <ul className="space-y-2">
                        {expenses.map((expense) => {
                            const isBusy = busyId === expense.id
                            const isPaid = expense.status === "paid"

                            return (
                                <li
                                    key={expense.id}
                                    className="flex flex-col gap-3 rounded-lg border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium">
                                            {expense.name}
                                        </p>
                                        {expense.description && (
                                            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                                {expense.description}
                                            </p>
                                        )}
                                        <p className="mt-1 text-[11px] text-muted-foreground">
                                            {isPaid && expense.paid_at
                                                ? `Paid ${formatDate(expense.paid_at)}`
                                                : `Recorded ${formatDate(expense.created_at)}`}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                                        <span className="text-sm font-semibold tabular-nums">
                                            {formatCurrency(expense.amount)}
                                        </span>

                                        <Badge
                                            variant={isPaid ? "default" : "outline"}
                                            className="gap-1.5 capitalize"
                                        >
                                            <span
                                                className={cn(
                                                    "h-1.5 w-1.5 rounded-full",
                                                    isPaid
                                                        ? "bg-emerald-500"
                                                        : "bg-amber-500"
                                                )}
                                            />
                                            {expense.status}
                                        </Badge>

                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-8 gap-1.5"
                                            disabled={isBusy}
                                            onClick={() => handleToggleStatus(expense)}
                                        >
                                            {isBusy ? (
                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            ) : isPaid ? (
                                                <Undo2 className="h-3.5 w-3.5" />
                                            ) : (
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                            )}
                                            {isPaid ? "Mark Unpaid" : "Mark Paid"}
                                        </Button>

                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                                            disabled={isBusy}
                                            aria-label={`Delete ${expense.name}`}
                                            onClick={() => setDeleteTarget(expense)}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                </div>
            )}

            {/* ---------- Add dialog ---------- */}
            <Dialog
                open={addOpen}
                onOpenChange={(open) => {
                    setAddOpen(open)
                    if (!open) setFormError(null)
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Add additional expense</DialogTitle>
                        <DialogDescription>
                            Record an extra charge on this case. It starts as
                            unpaid until you mark it paid.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleAdd} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="expense-name">Name</Label>
                            <Input
                                id="expense-name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Extra embalming"
                                autoFocus
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="expense-amount">Amount (₱)</Label>
                            <Input
                                id="expense-amount"
                                type="number"
                                min="0"
                                step="0.01"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder="0.00"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="expense-description">
                                Description (optional)
                            </Label>
                            <Textarea
                                id="expense-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows={3}
                                placeholder="What is this charge for?"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="expense-type">Type</Label>
                            <Select
                                items={expenseTypeItems}
                                value={type}
                                onValueChange={(v) => setType(v as "cremation" | "other")}
                                >
                                <SelectTrigger id="expense-type" className="w-full">
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    {expenseTypeItems.map((item) => (
                                    <SelectItem key={item.value} value={item.value}>
                                        {item.label}
                                    </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {formError && (
                            <p className="text-xs text-destructive">{formError}</p>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setAddOpen(false)}
                                disabled={submitting}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                className="gap-1.5"
                                disabled={submitting}
                            >
                                {submitting && (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                )}
                                Save Expense
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ---------- Delete confirmation ---------- */}
            <AlertDialog
                open={Boolean(deleteTarget)}
                onOpenChange={(open) => {
                    if (!open) setDeleteTarget(null)
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogMedia className="bg-destructive/10 text-destructive">
                            <Trash2 />
                        </AlertDialogMedia>
                        <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {deleteTarget
                                ? `"${deleteTarget.name}" (${formatCurrency(
                                      deleteTarget.amount
                                  )}) will be removed from this case. This action cannot be undone.`
                                : null}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={handleDelete}
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </section>
    )
}

export default AdditionalExpensesCard
