import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Eye, Pencil, Trash2, Clock } from "lucide-react"
import type { CasketRequest } from "@/types/manufacturing.type"

interface JobOrderTableProps {
  jobOrders: CasketRequest[]
  selectedIds: number[]
  onSelectionChange: (ids: number[]) => void
  onView?: (jobOrder: CasketRequest) => void
  onEdit?: (jobOrder: CasketRequest) => void
  onDelete?: (jobOrder: CasketRequest) => void
}

const statusConfig: Record<
  string,
  { variant: "default" | "secondary" | "outline"; label: string }
> = {
  pending: { variant: "secondary", label: "Pending" },
  carpenter_accepted: { variant: "default", label: "Carpenter Accepted" },
  carpented: { variant: "default", label: "Carpented" },
  painter_accepted: { variant: "default", label: "Painter Accepted" },
  painted: { variant: "default", label: "Painted" },
  designer_accepted: { variant: "default", label: "Designer Accepted" },
  done: { variant: "default", label: "Done" },
}

// ✅ FIX: Only locked when status is NOT pending
const isLocked = (jobOrder: CasketRequest) => {
  const status = jobOrder.manufactured_casket?.status
  return status !== "pending"
}

const JobOrderTable = ({
  jobOrders,
  selectedIds,
  onSelectionChange,
  onView,
  onEdit,
  onDelete,
}: JobOrderTableProps) => {
  const selectableRows = jobOrders.filter((j) => !isLocked(j))
  const selectableIds = selectableRows.map((j) => j.id)

  const allSelected =
    selectableIds.length > 0 &&
    selectableIds.every((id) => selectedIds.includes(id))

  const someSelected =
    selectableIds.some((id) => selectedIds.includes(id)) && !allSelected

  function toggleAll() {
    if (allSelected) onSelectionChange([])
    else onSelectionChange(selectableIds)
  }

  function toggleOne(id: number) {
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((x) => x !== id))
    } else {
      onSelectionChange([...selectedIds, id])
    }
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="w-[40px]">
              <Checkbox
                checked={allSelected || someSelected ? true : false}
                onCheckedChange={toggleAll}
                disabled={selectableIds.length === 0}
              />
            </TableHead>
            <TableHead>Serial #</TableHead>
            <TableHead>Casket Type</TableHead>
            <TableHead>Color</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Carpenter</TableHead>
            <TableHead>Deadline</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {jobOrders.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={8}
                className="py-12 text-center text-sm text-muted-foreground"
              >
                No job orders found.
              </TableCell>
            </TableRow>
          ) : (
            jobOrders.map((jobOrder) => {
              const locked = isLocked(jobOrder)
              const isSelected = selectedIds.includes(jobOrder.id)
              const mc = jobOrder.manufactured_casket
              const status = mc?.status ?? "pending"
              const config = statusConfig[status] ?? statusConfig.pending

              const deadlineDate = jobOrder.deadline
                ? new Date(jobOrder.deadline)
                : null
              const isOverdue =
                deadlineDate && deadlineDate.getTime() < Date.now()
              const daysLeft = deadlineDate
                ? Math.ceil(
                    (deadlineDate.getTime() - Date.now()) /
                      (1000 * 60 * 60 * 24)
                  )
                : null
              const isSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 3

              return (
                <TableRow
                  key={jobOrder.id}
                  data-state={isSelected ? "selected" : undefined}
                  className="transition-colors hover:bg-muted/50"
                >
                  <TableCell>
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleOne(jobOrder.id)}
                      disabled={locked}
                    />
                  </TableCell>

                  <TableCell className="font-mono text-xs font-medium">
                    {mc?.serial_num ?? "—"}
                  </TableCell>

                  <TableCell className="font-medium">
                    {jobOrder.casket?.type ?? "—"}
                  </TableCell>

                  <TableCell className="text-sm text-muted-foreground">
                    {jobOrder.casket?.color ?? "—"}
                  </TableCell>

                  <TableCell>
                    <Badge variant={config.variant}>{config.label}</Badge>
                  </TableCell>

                  <TableCell className="text-sm">
                    {mc?.carpenter ? (
                      <span className="font-medium">
                        {mc.carpenter.f_name} {mc.carpenter.l_name}
                      </span>
                    ) : (
                      <span className="italic text-muted-foreground">
                        Unassigned
                      </span>
                    )}
                  </TableCell>

                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-xs font-medium">
                        {jobOrder.deadline ?? "—"}
                      </span>
                      {deadlineDate && (
                        <span
                          className={`text-[10px] ${
                            isOverdue
                              ? "text-red-500"
                              : isSoon
                                ? "text-yellow-500"
                                : "text-muted-foreground"
                          }`}
                        >
                          <Clock className="mr-1 inline h-2.5 w-2.5" />
                          {isOverdue
                            ? "Overdue"
                            : daysLeft === 0
                              ? "Today"
                              : `${daysLeft}d left`}
                        </span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 cursor-pointer"
                        onClick={() => onView?.(jobOrder)}
                        title="View"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 cursor-pointer"
                        onClick={() => onEdit?.(jobOrder)}
                        disabled={locked}
                        title={
                          locked
                            ? "Cannot edit — already accepted"
                            : "Edit"
                        }
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 cursor-pointer text-destructive hover:bg-destructive/10"
                        onClick={() => onDelete?.(jobOrder)}
                        disabled={locked}
                        title={
                          locked
                            ? "Cannot delete — already accepted"
                            : "Delete"
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}

export default JobOrderTable