import * as React from "react"
import { toast } from "sonner"
import type { AxiosError } from "axios"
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Archive, CalendarCheck, Info, Loader2 } from "lucide-react"
import TimeField from "@/components/case/create/TimeField"
import type { FuneralCase, IntermentType } from "@/types/case.type"
import { updateInternment } from "@/services/case.service"
import { extractApiError } from "@/lib/apiError"

/**
 * Admin-only editor for a case's internment details, opened from the
 * "Case & Internment" card on the wake schedule detail view.
 *
 * The API hands `interment_time` back as `02:30 PM` while <TimeField> works
 * in 24-hour `14:30`, so the value is converted on the way in and sent back
 * as `H:i` to match the backend validation.
 */

const to24Hour = (value?: string | null): string => {
    if (!value) return ""
    const match = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)?\s*$/i.exec(value)
    if (!match) return ""

    let hours = Number(match[1])
    const meridiem = match[3]?.toUpperCase()
    if (meridiem === "PM" && hours < 12) hours += 12
    if (meridiem === "AM" && hours === 12) hours = 0

    return `${String(hours).padStart(2, "0")}:${match[2]}`
}

const INTERMENT_TYPE_LABELS: Record<string, string> = {
    burial: "Burial",
    cremation: "Cremation",
}

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    funeralCase: FuneralCase
    onSaved: (updated: FuneralCase) => void
}

const EditInternmentDialog = ({
    open,
    onOpenChange,
    funeralCase,
    onSaved,
}: Props) => {
    const [date, setDate] = React.useState("")
    const [time, setTime] = React.useState("")
    const [place, setPlace] = React.useState("")
    const [type, setType] = React.useState<IntermentType>("burial")

    const [fieldErrors, setFieldErrors] = React.useState<
        Record<string, string>
    >({})
    const [error, setError] = React.useState<string | null>(null)
    const [submitting, setSubmitting] = React.useState(false)

    /* Prefill from the case every time the dialog opens. */
    React.useEffect(() => {
        if (!open) return
        setDate(funeralCase.interment_date?.slice(0, 10) ?? "")
        setTime(to24Hour(funeralCase.interment_time))
        setPlace(funeralCase.interment_place ?? "")
        setType(funeralCase.interment_type || "burial")
        setFieldErrors({})
        setError(null)
        setSubmitting(false)
    }, [open, funeralCase])

    const clearFieldError = (key: string) =>
        setFieldErrors((prev) => {
            if (!prev[key]) return prev
            const next = { ...prev }
            delete next[key]
            return next
        })

    const handleSubmit = async () => {
        if (submitting) return

        if (!type) {
            setFieldErrors({ interment_type: "Select an interment type." })
            return
        }

        setFieldErrors({})
        setError(null)

        try {
            setSubmitting(true)
            const updated = await updateInternment(funeralCase.id, {
                interment_date: date || null,
                interment_time: time || null,
                interment_place: place.trim() || null,
                interment_type: type,
            })
            toast.success("Internment details updated.")
            onSaved(updated)
            onOpenChange(false)
        } catch (err) {
            const backendErrors = (
                err as AxiosError<{ errors?: Record<string, string[]> }>
            ).response?.data?.errors

            if (backendErrors) {
                const flat: Record<string, string> = {}
                for (const [key, messages] of Object.entries(backendErrors)) {
                    flat[key] = messages[0] ?? "Invalid value"
                }
                setFieldErrors(flat)
                toast.error(Object.values(flat)[0] ?? "Validation failed")
            } else {
                const message = extractApiError(
                    err,
                    "Failed to update internment details.",
                )
                setError(message)
                toast.error(message)
            }
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => !submitting && onOpenChange(next)}
        >
            <DialogContent className="max-w-xl! gap-0 overflow-hidden p-0">
                <DialogHeader className="space-y-3 border-b bg-muted/30 px-6 py-5">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Archive className="h-5 w-5" />
                        </div>

                        <div className="space-y-1">
                            <DialogTitle className="text-base font-semibold">
                                Edit Internment Details
                            </DialogTitle>
                            <DialogDescription className="text-sm leading-relaxed">
                                Update when and where the interment for{" "}
                                <span className="font-medium text-foreground">
                                    {funeralCase.case_number}
                                </span>{" "}
                                takes place.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="max-h-[65vh] space-y-5 overflow-y-auto px-6 py-5">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>
                                Interment Type
                                <span className="ml-0.5 text-red-500">*</span>
                            </Label>
                            <Select
                                value={type}
                                onValueChange={(value) => {
                                    setType(value as IntermentType)
                                    clearFieldError("interment_type")
                                }}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select interment type">
                                        {INTERMENT_TYPE_LABELS[type] ?? null}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="burial">
                                        Burial
                                    </SelectItem>
                                    <SelectItem value="cremation">
                                        Cremation
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            {fieldErrors.interment_type && (
                                <p className="text-xs text-destructive">
                                    {fieldErrors.interment_type}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label>
                                Interment Date
                                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                                    (Optional)
                                </span>
                            </Label>
                            <Input
                                type="date"
                                value={date}
                                disabled={submitting}
                                onChange={(event) => {
                                    setDate(event.target.value)
                                    clearFieldError("interment_date")
                                }}
                            />
                            {fieldErrors.interment_date && (
                                <p className="text-xs text-destructive">
                                    {fieldErrors.interment_date}
                                </p>
                            )}
                        </div>

                        <TimeField
                            value={time}
                            onChange={(next) => {
                                setTime(next)
                                clearFieldError("interment_time")
                            }}
                            error={fieldErrors.interment_time}
                        />

                        <div className="space-y-2">
                            <Label>
                                Interment Place
                                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                                    (Optional)
                                </span>
                            </Label>
                            <Input
                                placeholder="e.g. Manila Memorial Park"
                                value={place}
                                disabled={submitting}
                                onChange={(event) => {
                                    setPlace(event.target.value)
                                    clearFieldError("interment_place")
                                }}
                            />
                            {fieldErrors.interment_place && (
                                <p className="text-xs text-destructive">
                                    {fieldErrors.interment_place}
                                </p>
                            )}
                        </div>
                    </div>

                    <p className="flex items-start gap-2 rounded-lg border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                            This only updates the interment details — the wake
                            board date stays the date the case was filed.
                        </span>
                    </p>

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
                    <Button onClick={() => void handleSubmit()} disabled={submitting}>
                        {submitting ? (
                            <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Saving…
                            </>
                        ) : (
                            <>
                                <CalendarCheck className="h-3.5 w-3.5" />
                                Save Changes
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default EditInternmentDialog
