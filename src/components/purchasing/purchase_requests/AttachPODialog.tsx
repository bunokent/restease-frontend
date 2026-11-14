import { fetchDraftPOs } from "@/services/purchasing.service"
import type { PurchaseOrder, Supplier } from "@/types/purchasing.type"
import { useEffect, useMemo, useState } from "react"
import { Search } from "lucide-react"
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
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"

type AttachPODialogProps = {
  supplier_id: Supplier["id"] | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Fires with the full PO the user picked. Parent stores it. */
  onAttach: (po: PurchaseOrder) => void
}

const AttachPODialog = ({
  supplier_id,
  open,
  onOpenChange,
  onAttach,
}: AttachPODialogProps) => {
  const [data, setData] = useState<PurchaseOrder[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState<string>("")
  const [query, setQuery] = useState("")

  useEffect(() => {
    if (!open || !supplier_id) return

    let cancelled = false
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true)
    setSelectedId("")
    setQuery("")

    async function getDraftPOs() {
      try {
        const response = await fetchDraftPOs(supplier_id ?? "")
        if (cancelled) return
        setData(response.data ?? [])
      } catch (error) {
        if (cancelled) return
        console.error(error)
        setData([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    getDraftPOs()
    return () => {
      cancelled = true
    }
  }, [open, supplier_id])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return data
    return data.filter((po) =>
      String(po.po_number ?? "")
        .toLowerCase()
        .includes(q)
    )
  }, [data, query])

  const selectedPO = useMemo(
    () => data.find((p) => p.id === selectedId) ?? null,
    [data, selectedId]
  )

  function handleConfirm() {
    if (!selectedPO) return
    onAttach(selectedPO)
    onOpenChange(false)
  }

  const isEmpty = !loading && data.length === 0
  const noMatches = !loading && data.length > 0 && filtered.length === 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Attach to Existing Purchase Order</DialogTitle>
          <DialogDescription>
            Pick a draft purchase order to attach these items to. Cancel to
            create a new PO instead.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {/* Search */}
          <div className="relative">
            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by PO number…"
              className="pl-8"
              disabled={loading || isEmpty}
            />
          </div>

          {/* Table */}
          <div className="max-h-[320px] overflow-y-auto rounded-md border">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10" />
                  <TableHead>PO Number</TableHead>
                  <TableHead className="hidden w-28 sm:table-cell">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {loading ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={3}
                      className="h-32 text-center text-sm text-muted-foreground"
                    >
                      Loading…
                    </TableCell>
                  </TableRow>
                ) : isEmpty ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={3}
                      className="h-32 text-center text-sm text-muted-foreground"
                    >
                      No draft purchase orders found for this supplier.
                    </TableCell>
                  </TableRow>
                ) : noMatches ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={3}
                      className="h-32 text-center text-sm text-muted-foreground"
                    >
                      No purchase orders match “{query}”.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((po) => {
                    const isSelected = selectedId === po.id
                    return (
                      <TableRow
                        key={po.id}
                        onClick={() => setSelectedId(po.id)}
                        className={cn(
                          "cursor-pointer",
                          isSelected && "bg-muted hover:bg-muted"
                        )}
                      >
                        <TableCell className="w-10">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => setSelectedId(po.id)}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Select ${po.po_number}`}
                          />
                        </TableCell>
                        <TableCell className="font-medium">
                          {po.po_number}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge variant="secondary">Draft</Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        <DialogFooter className="sm:items-center">
          <p className="mr-auto text-xs text-muted-foreground">
            {loading
              ? "Fetching draft POs…"
              : `${filtered.length} of ${data.length} draft PO${
                  data.length === 1 ? "" : "s"
                }`}
            {selectedPO ? ` · ${selectedPO.po_number} selected` : ""}
          </p>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={!selectedId}>
            Attach
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default AttachPODialog
