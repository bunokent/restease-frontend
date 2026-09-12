import type { Request } from "@/types/purchasing.type"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ClipboardList } from "lucide-react"

const MIN_SELECTION = 2

type SelectBulkPRDialogProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data: Request[]
  selectedIds: Request["id"][]
  setSelectedIds: React.Dispatch<React.SetStateAction<Request["id"][]>>
}

const SelectBulkPRDialog = ({
  open,
  setOpen,
  data,
  selectedIds,
  setSelectedIds,
}: SelectBulkPRDialogProps) => {
  function toggleSelected(id: string, checked: boolean) {
    setSelectedIds((prev) =>
      checked ? [...prev, id] : prev.filter((selectedId) => selectedId !== id)
    )
  }

  function toggleSelectAll(checked: boolean) {
    setSelectedIds(checked ? data.map((req) => req.id) : [])
  }

  const allSelected = data.length > 0 && selectedIds.length === data.length
  const someSelected =
    selectedIds.length > 0 && selectedIds.length < data.length

  const proceedHref = `bulk-create?ids=${selectedIds.join(",")}`

  const canProceed = selectedIds.length >= MIN_SELECTION
  const remainingToMin = MIN_SELECTION - selectedIds.length

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="space-y-1.5 border-b px-6 py-5">
          <DialogTitle className="text-lg">
            Select Purchase Requests
          </DialogTitle>
          <DialogDescription>
            Choose at least two pending requests to convert into a bulk purchase
            order.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-105">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-background shadow-[inset_0_-1px_0] shadow-border">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10 pl-6">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={(checked) => toggleSelectAll(!!checked)}
                    aria-label="Select all"
                    className={
                      someSelected && !allSelected
                        ? "data-[state=unchecked]:bg-primary/30 data-[state=unchecked]:text-primary-foreground"
                        : undefined
                    }
                  />
                </TableHead>
                <TableHead className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Request #
                </TableHead>
                <TableHead className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Requestor
                </TableHead>
                <TableHead className="pr-6 text-right text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Items
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={4} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      <ClipboardList className="h-8 w-8 opacity-40" />
                      <p className="text-sm">No pending purchase requests</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                data.map((req) => {
                  const isSelected = selectedIds.includes(req.id)
                  return (
                    <TableRow
                      key={req.id}
                      data-state={isSelected ? "selected" : undefined}
                      className="cursor-pointer transition-colors data-[state=selected]:bg-primary/5"
                      onClick={() => toggleSelected(req.id, !isSelected)}
                    >
                      <TableCell
                        className="pl-6"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) =>
                            toggleSelected(req.id, checked)
                          }
                        />
                      </TableCell>
                      <TableCell className="font-medium">
                        {req.request_number}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {req.employee
                          ? `${req.employee.f_name} ${req.employee.l_name}`
                          : "—"}
                      </TableCell>
                      <TableCell className="pr-6 text-right">
                        <Badge variant="secondary" className="font-normal">
                          {req?.request_items_count ?? 0}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </ScrollArea>

        <DialogFooter className="flex items-center justify-between gap-2 border-t px-6 sm:justify-between">
          <span className="text-sm text-muted-foreground">
            {selectedIds.length === 0 && "No requests selected"}
            {selectedIds.length > 0 && !canProceed && (
              <>
                <span className="font-medium text-foreground">
                  {selectedIds.length}
                </span>{" "}
                selected — select {remainingToMin} more to continue
              </>
            )}
            {canProceed && (
              <>
                <span className="font-medium text-foreground">
                  {selectedIds.length}
                </span>{" "}
                selected
              </>
            )}
          </span>
          <div className="flex gap-2 pb-4">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            {canProceed ? (
              <Link to={proceedHref} onClick={() => setOpen(false)}>
                <Button>Proceed</Button>
              </Link>
            ) : (
              <Button disabled>Proceed</Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default SelectBulkPRDialog
