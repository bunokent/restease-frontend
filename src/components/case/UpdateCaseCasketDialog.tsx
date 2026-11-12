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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { AlertTriangle, Box, Loader2 } from "lucide-react"
import type { FuneralCase } from "@/types/case.type"
import type { CasketOption } from "@/types/manufacturing.type"
import { fetchCasketOptions } from "@/services/manufacturing.service"
import { updateCaseCasket } from "@/services/case.service"
import { extractApiError } from "@/lib/apiError"

const formatPeso = (value: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
  }).format(value)

/** "Wood (Brown, Medium)" — the casket's type with its color and size. */
const casketTypeLabel = (option: CasketOption): string => {
  const parts = [option.color, option.size].filter(Boolean).join(", ")
  return parts ? `${option.type} (${parts})` : option.type
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  funeralCase: FuneralCase
  onSaved: (updated: FuneralCase) => void
}

/**
 * Admin-only replacement of the casket linked to a pending case whose
 * casket has run out of stock. Only caskets with stock on hand can be
 * picked, and the package price is left untouched — this is a stock fix,
 * not a paid casket upgrade.
 */
const UpdateCaseCasketDialog = ({
  open,
  onOpenChange,
  funeralCase,
  onSaved,
}: Props) => {
  /* `null` means the catalog has not been loaded yet (or was reset on
   * close) — that is also the loading flag. */
  const [options, setOptions] = React.useState<CasketOption[] | null>(null)
  const [selectedId, setSelectedId] = React.useState<string>("")
  const [saving, setSaving] = React.useState(false)

  const loadingOptions = options === null

  const clientPackage = funeralCase.client_package
  const servicePackage = clientPackage?.service_package
  const currentCasket = clientPackage?.casket ?? servicePackage?.casket ?? null

  /* A replacement must actually be on hand and must differ from the
   * casket already linked to the case. */
  const inStockOptions = React.useMemo(
    () =>
      (options ?? []).filter(
        (option) => option.stock >= 1 && option.value !== currentCasket?.id
      ),
    [options, currentCasket?.id]
  )

  const selectedOption =
    inStockOptions.find((option) => String(option.value) === selectedId) ?? null

  /* Load the casket catalog whenever the dialog opens. */
  React.useEffect(() => {
    if (!open) return

    let cancelled = false

    fetchCasketOptions()
      .then((data) => {
        if (!cancelled) setOptions(data ?? [])
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setOptions([])
        toast.error(extractApiError(error, "Failed to load caskets."))
      })

    return () => {
      cancelled = true
    }
  }, [open])

  /* Clear the selection and the catalog when the dialog closes so the
   * next open starts from a fresh load. */
  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setSelectedId("")
      setOptions(null)
    }
    onOpenChange(next)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!selectedOption) return

    setSaving(true)
    try {
      const updated = await updateCaseCasket(funeralCase.id, {
        casket_id: selectedOption.value,
      })
      toast.success("Case casket updated successfully.")
      onSaved(updated)
      handleOpenChange(false)
    } catch (error: unknown) {
      toast.error(extractApiError(error, "Failed to update the case casket."))
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving) handleOpenChange(next)
      }}
    >
      <DialogContent className="max-w-4xl!">
        <DialogHeader>
          <DialogTitle>Update Case Casket</DialogTitle>
          <DialogDescription>
            The casket linked to{" "}
            <span className="font-medium">{funeralCase.case_number}</span> is
            out of stock, so the case cannot be approved. Pick a casket with
            stock available — the package price stays the same.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Current casket */}
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Current casket
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Box className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {currentCasket?.type ?? "—"}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[currentCasket?.color, currentCasket?.size]
                      .filter(Boolean)
                      .join(", ") || "—"}
                  </p>
                </div>
              </div>
              <Badge variant="destructive" className="shrink-0">
                Out of stock
              </Badge>
            </div>
          </div>

          {/* Replacement */}
          <div className="space-y-2">
            <Label htmlFor="replacement-casket">Replacement casket</Label>
            <Select
              value={selectedId}
              onValueChange={(value) => setSelectedId(value ?? "")}
              disabled={loadingOptions || saving}
            >
              <SelectTrigger id="replacement-casket" className="w-full">
                <SelectValue placeholder="Select a casket with stock">
                  {selectedOption
                    ? casketTypeLabel(selectedOption)
                    : "Select a casket with stock"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {loadingOptions ? (
                  <SelectItem
                    disabled
                    value="__loading"
                    className="text-xs text-muted-foreground"
                  >
                    Loading caskets…
                  </SelectItem>
                ) : inStockOptions.length === 0 ? (
                  <SelectItem
                    disabled
                    value="__empty"
                    className="text-xs text-muted-foreground"
                  >
                    No casket has stock available
                  </SelectItem>
                ) : (
                  inStockOptions.map((option) => (
                    <SelectItem key={option.value} value={String(option.value)}>
                      <div className="flex w-full items-center justify-between gap-3">
                        <span className="min-w-0 flex-1 truncate">
                          {casketTypeLabel(option)}
                        </span>
                        <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                          {option.stock} in stock
                        </span>
                        <span className="shrink-0 text-[11px] tabular-nums">
                          {formatPeso(option.price)}
                        </span>
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {!loadingOptions && inStockOptions.length === 0 && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                No casket on hand can replace this one. Replenish casket
                stock from the inventory instead.
              </span>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving || loadingOptions || !selectedOption}
            >
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Update Casket
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default UpdateCaseCasketDialog
