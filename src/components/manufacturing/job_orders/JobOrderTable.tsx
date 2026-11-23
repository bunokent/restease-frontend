import { useState, useEffect } from "react"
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
import { Eye, Pencil, Trash2, Clock, Package } from "lucide-react"
import type { CasketRequest } from "@/types/manufacturing.type"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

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

const isLocked = (jobOrder: CasketRequest) => {
  const status = jobOrder.manufactured_casket?.status
  return status !== "pending"
}

// ✅ Helper function to determine whose name to show based on status
const getCurrentWorker = (mc: any, status: string) => {
  if (!mc) return { name: "Unassigned", role: "" };

  const getFullName = (emp: any) => emp ? `${emp.f_name} ${emp.l_name}` : null;

  // If it's in the painting phase, show the painter
  if (["painter_accepted", "painted"].includes(status)) {
    return { name: getFullName(mc.painter) || "Unassigned", role: "Painter" };
  }
  
  // If it's in the design phase, show the designer
  if (["designer_accepted", "done"].includes(status)) {
    return { name: getFullName(mc.designer) || "Unassigned", role: "Designer" };
  }
  
  // Default to carpenter (for pending, carpenter_accepted, carpented)
  return { name: getFullName(mc.carpenter) || "Unassigned", role: "Carpenter" };
}

const PAGE_SIZE = 7

const JobOrderTable = ({
  jobOrders,
  selectedIds,
  onSelectionChange,
  onView,
  onEdit,
  onDelete,
}: JobOrderTableProps) => {
  const [page, setPage] = useState(1)

  // Reset page when the jobOrders array changes (e.g., switching tabs)
  useEffect(() => {
    setPage(1)
  }, [jobOrders])

  const totalPages = Math.ceil(jobOrders.length / PAGE_SIZE)
  const startIndex = (page - 1) * PAGE_SIZE
  const paginatedJobOrders = jobOrders.slice(startIndex, startIndex + PAGE_SIZE)

  // Selection logic scoped to current page
  const selectableRows = paginatedJobOrders.filter((j) => !isLocked(j))
  const selectableIds = selectableRows.map((j) => j.id)

  const allSelected =
    selectableIds.length > 0 &&
    selectableIds.every((id) => selectedIds.includes(id))

  const someSelected =
    selectableIds.some((id) => selectedIds.includes(id)) && !allSelected

  function toggleAll() {
    if (allSelected) {
      onSelectionChange(selectedIds.filter((id) => !selectableIds.includes(id)))
    } else {
      const newSelections = new Set([...selectedIds, ...selectableIds])
      onSelectionChange(Array.from(newSelections))
    }
  }

  function toggleOne(id: number) {
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((x) => x !== id))
    } else {
      onSelectionChange([...selectedIds, id])
    }
  }

  return (
    <Card className="gap-0 overflow-hidden py-0 border-0 shadow-none sm:border sm:shadow-sm">
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="w-[40px] pl-6">
                <Checkbox
                  checked={allSelected || someSelected ? true : false}
                  onCheckedChange={toggleAll}
                  disabled={selectableIds.length === 0}
                />
              </TableHead>
              <TableHead className="text-xs font-medium tracking-wider uppercase">
                Serial #
              </TableHead>
              <TableHead className="text-xs font-medium tracking-wider uppercase">
                Casket Type
              </TableHead>
              <TableHead className="text-xs font-medium tracking-wider uppercase">
                Color
              </TableHead>
              <TableHead className="text-xs font-medium tracking-wider uppercase">
                Status
              </TableHead>
              
              {/* ✅ Changed Header from Carpenter to Worker */}
              <TableHead className="text-xs font-medium tracking-wider uppercase">
                Worker
              </TableHead>
              
              <TableHead className="text-xs font-medium tracking-wider uppercase">
                Deadline
              </TableHead>
              <TableHead className="pr-6 text-right text-xs font-medium tracking-wider uppercase">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedJobOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="rounded-full bg-muted p-3">
                      <Package className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">No Job Orders Found</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">There are no job orders in this status.</p>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              paginatedJobOrders.map((jobOrder) => {
                const locked = isLocked(jobOrder)
                const isSelected = selectedIds.includes(jobOrder.id)
                const mc = jobOrder.manufactured_casket
                const status = mc?.status ?? "pending"
                const config = statusConfig[status] ?? statusConfig.pending

                // ✅ Get the current worker based on status
                const currentWorker = getCurrentWorker(mc, status)

                const deadlineDate = jobOrder.deadline ? new Date(jobOrder.deadline) : null
                const isOverdue = deadlineDate && deadlineDate.getTime() < Date.now()
                const daysLeft = deadlineDate
                  ? Math.ceil((deadlineDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                  : null
                const isSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 3

                return (
                  <TableRow
                    key={jobOrder.id}
                    data-state={isSelected ? "selected" : undefined}
                    className="transition-colors hover:bg-muted/40"
                  >
                    <TableCell className="pl-6">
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
                      <Badge variant="outline" className="capitalize">
                        {jobOrder.casket?.type ?? "—"}
                      </Badge>
                      {jobOrder.is_urgent && (
                        <Badge variant="destructive" className="ml-1 text-xs">
                          URGENT
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground capitalize">
                      {jobOrder.casket?.color ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={config.variant}>{config.label}</Badge>
                    </TableCell>
                    
                    {/* ✅ Dynamic Worker Cell */}
                    <TableCell className="text-sm">
                      {currentWorker.name !== "Unassigned" ? (
                        <div className="flex flex-col">
                          <span className="font-medium">{currentWorker.name}</span>
                          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{currentWorker.role}</span>
                        </div>
                      ) : (
                        <span className="italic text-muted-foreground">Unassigned</span>
                      )}
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-xs font-medium">{jobOrder.deadline ?? "—"}</span>
                        {deadlineDate && (
                          <span
                            className={cn(
                              "text-[10px]",
                              isOverdue ? "text-red-500" : isSoon ? "text-yellow-500" : "text-muted-foreground"
                            )}
                          >
                            <Clock className="mr-1 inline h-2.5 w-2.5" />
                            {isOverdue ? "Overdue" : daysLeft === 0 ? "Today" : `${daysLeft}d left`}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <div className="flex justify-end gap-2">
                        {/* ✅ THIS IS THE VIEW BUTTON YOU WERE LOOKING FOR */}
                        <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => onView?.(jobOrder)} title="View">
                          <Eye className="mr-1 h-3.5 w-3.5" />
                          View
                        </Button>
                        <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => onEdit?.(jobOrder)} disabled={locked} title={locked ? "Cannot edit" : "Edit"}>
                          <Pencil className="mr-1 h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button variant="outline" size="sm" className="cursor-pointer text-destructive hover:bg-destructive/10" onClick={() => onDelete?.(jobOrder)} disabled={locked} title={locked ? "Cannot delete" : "Delete"}>
                          <Trash2 className="mr-1 h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </CardContent>

      {/* Pagination Footer */}
      {jobOrders.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between border-t px-6 py-3 text-sm gap-4">
          <span className="text-muted-foreground">
            Showing {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, jobOrders.length)} of {jobOrders.length}
          </span>
          <Pagination className="mx-0 w-auto justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={page <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
              <PaginationItem>
                <span className="text-sm font-medium text-muted-foreground px-4">
                  Page {page} of {totalPages}
                </span>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext 
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className={page >= totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </Card>
  )
}

export default JobOrderTable