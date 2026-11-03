import { useState, useMemo } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import { ArrowDown, ArrowUp, Eye } from "lucide-react"
import type { CasketRequest } from "@/types/manufacturing.type"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import JobOrderDetails from "@/components/manufacturing/job_orders/JobOrderDetails" // ✅ Make sure this path is correct

export interface WorkerInfo {
  id: string
  f_name: string
  l_name: string
  m_name?: string
}

interface WorkerHistoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  worker: WorkerInfo | null
  jobOrders: CasketRequest[]
}

const PAGE_SIZE = 5

const WorkerHistoryDialog = ({
  open,
  onOpenChange,
  worker,
  jobOrders,
}: WorkerHistoryDialogProps) => {
  const [page, setPage] = useState(1)
  const [sortAsc, setSortAsc] = useState(false) // false = Descending (newest first)

  // ✅ States for the nested Job Order Details modal
  const [selectedJob, setSelectedJob] = useState<CasketRequest | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)

  // Filter job orders this worker touched
  const history = useMemo(() => {
    if (!worker) return []
    return jobOrders.filter((job) => {
      const mc = job.manufactured_casket
      return (
        mc?.carpenter?.id === worker.id ||
        mc?.painter?.id === worker.id ||
        mc?.designer?.id === worker.id
      )
    })
  }, [jobOrders, worker])

  // Sort history by deadline
  const sortedHistory = useMemo(() => {
    return [...history].sort((a, b) => {
      const dateA = a.deadline ? new Date(a.deadline).getTime() : 0
      const dateB = b.deadline ? new Date(b.deadline).getTime() : 0
      return sortAsc ? dateA - dateB : dateB - dateA
    })
  }, [history, sortAsc])

  // Pagination
  const totalPages = Math.ceil(sortedHistory.length / PAGE_SIZE)
  const startIndex = (page - 1) * PAGE_SIZE
  const paginatedHistory = sortedHistory.slice(startIndex, startIndex + PAGE_SIZE)

  if (!worker) return null

  // ✅ Count ONLY jobs where this worker actually COMPLETED the work
  const completedAsCarpenter = history.filter((j) => {
    const mc = j.manufactured_casket
    if (mc?.carpenter?.id !== worker.id) return false
    const doneStatuses = ["carpented", "painter_accepted", "painted", "designer_accepted", "done"]
    return doneStatuses.includes(mc?.status ?? "")
  }).length

  const completedAsPainter = history.filter((j) => {
    const mc = j.manufactured_casket
    if (mc?.painter?.id !== worker.id) return false
    const doneStatuses = ["painted", "designer_accepted", "done"]
    return doneStatuses.includes(mc?.status ?? "")
  }).length

  const completedAsDesigner = history.filter((j) => {
    const mc = j.manufactured_casket
    if (mc?.designer?.id !== worker.id) return false
    return mc?.status === "done"
  }).length

  const activeWorker = worker

  const getRoleBadges = (job: CasketRequest): string[] => {
    const mc = job.manufactured_casket
    const roles: string[] = []
    if (mc?.carpenter?.id === activeWorker.id) roles.push("Carpenter")
    if (mc?.painter?.id === activeWorker.id) roles.push("Painter")
    if (mc?.designer?.id === activeWorker.id) roles.push("Designer")
    return roles
  }

  const toggleSort = () => setSortAsc((prev) => !prev)

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {worker.f_name} {worker.l_name}
            </DialogTitle>
          </DialogHeader>

          {/* Worker Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Worker Details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Full Name</p>
                <p className="font-medium">
                  {worker.f_name} {worker.m_name ?? ""} {worker.l_name}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Employee ID</p>
                <p className="font-mono text-xs">{worker.id}</p>
              </div>
            </CardContent>
          </Card>

          {/* Completed Stats */}
          <div className="grid grid-cols-3 gap-3">
            <Card>
              <CardContent className="flex flex-col items-center p-4">
                <span className="text-2xl font-bold">{completedAsCarpenter}</span>
                <span className="text-xs text-muted-foreground">Caskets Carpented</span>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col items-center p-4">
                <span className="text-2xl font-bold">{completedAsPainter}</span>
                <span className="text-xs text-muted-foreground">Caskets Painted</span>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col items-center p-4">
                <span className="text-2xl font-bold">{completedAsDesigner}</span>
                <span className="text-xs text-muted-foreground">Caskets Designed</span>
              </CardContent>
            </Card>
          </div>

          {/* History Table */}
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="flex flex-row items-center justify-between border-b px-6 py-4">
              <CardTitle className="text-sm">
                Casket History ({history.length})
              </CardTitle>
              <Button variant="outline" size="sm" onClick={toggleSort} className="h-8">
                {sortAsc ? (
                  <ArrowUp className="mr-1 h-3.5 w-3.5" />
                ) : (
                  <ArrowDown className="mr-1 h-3.5 w-3.5" />
                )}
                Sort by Date
              </Button>
            </CardHeader>
            
            <CardContent className="p-0">
              {history.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No caskets worked on yet.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead className="pl-6">Serial #</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Role(s)</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead 
                        className="cursor-pointer select-none hover:text-foreground"
                        onClick={toggleSort}
                      >
                        <div className="flex items-center gap-1">
                          Deadline
                          {sortAsc ? (
                            <ArrowUp className="h-3 w-3" />
                          ) : (
                            <ArrowDown className="h-3 w-3" />
                          )}
                        </div>
                      </TableHead>
                      {/* ✅ Added Actions Column */}
                      <TableHead className="text-right pr-6">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedHistory.map((job) => (
                      <TableRow key={job.id}>
                        <TableCell className="pl-6 font-mono text-xs">
                          {job.manufactured_casket?.serial_num ?? "—"}
                        </TableCell>
                        <TableCell>{job.casket?.type ?? "—"}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {getRoleBadges(job).map((role) => (
                              <Badge key={role} variant="outline">
                                {role}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge>{job.manufactured_casket?.status ?? "—"}</Badge>
                        </TableCell>
                        <TableCell>{job.deadline ?? "—"}</TableCell>
                        {/* ✅ Added View Action Button */}
                        <TableCell className="text-right pr-6">
                          <Button
                            size="icon"
                            variant="outline"
                            className="cursor-pointer"
                            onClick={() => {
                              setSelectedJob(job)
                              setDetailsOpen(true)
                            }}
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>

            {/* Pagination Footer */}
            {history.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between border-t px-6 py-3 text-sm gap-4">
                <span className="text-muted-foreground">
                  Showing {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, history.length)} of {history.length}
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
        </DialogContent>
      </Dialog>

      {/* ✅ Nested Dialog for Job Order Details */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              Job Order {selectedJob?.manufactured_casket?.serial_num ?? ""}
            </DialogTitle>
          </DialogHeader>
          {selectedJob && <JobOrderDetails jobOrder={selectedJob} />}
        </DialogContent>
      </Dialog>
    </>
  )
}

export default WorkerHistoryDialog