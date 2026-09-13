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
import type { CasketRequest } from "@/types/manufacturing.type"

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

const WorkerHistoryDialog = ({
  open,
  onOpenChange,
  worker,
  jobOrders,
}: WorkerHistoryDialogProps) => {
  if (!worker) return null

  // Filter job orders this worker touched
  const history = jobOrders.filter((job) => {
    const mc = job.manufactured_casket
    return (
      mc?.carpenter?.id === worker.id ||
      mc?.painter?.id === worker.id ||
      mc?.designer?.id === worker.id
    )
  })

  // ✅ Count ONLY jobs where this worker actually COMPLETED the work
  // Statuses flow: pending → carpenter_accepted → carpented → painter_accepted → painted → designer_accepted → done
  const completedAsCarpenter = history.filter((j) => {
    const mc = j.manufactured_casket
    if (mc?.carpenter?.id !== worker.id) return false
    // Carpenter done when status is at least "carpented"
    const doneStatuses = [
      "carpented",
      "painter_accepted",
      "painted",
      "designer_accepted",
      "done",
    ]
    return doneStatuses.includes(mc?.status ?? "")
  }).length

  const completedAsPainter = history.filter((j) => {
    const mc = j.manufactured_casket
    if (mc?.painter?.id !== worker.id) return false
    // Painter done when status is at least "painted"
    const doneStatuses = ["painted", "designer_accepted", "done"]
    return doneStatuses.includes(mc?.status ?? "")
  }).length

  const completedAsDesigner = history.filter((j) => {
    const mc = j.manufactured_casket
    if (mc?.designer?.id !== worker.id) return false
    // Designer done when status is "done"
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

  return (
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
              <span className="text-2xl font-bold">
                {completedAsCarpenter}
              </span>
              <span className="text-xs text-muted-foreground">
                Caskets Carpented
              </span>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col items-center p-4">
              <span className="text-2xl font-bold">{completedAsPainter}</span>
              <span className="text-xs text-muted-foreground">
                Caskets Painted
              </span>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col items-center p-4">
              <span className="text-2xl font-bold">{completedAsDesigner}</span>
              <span className="text-xs text-muted-foreground">
                Caskets Designed
              </span>
            </CardContent>
          </Card>
        </div>

        {/* History Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              Casket History ({history.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No caskets worked on yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Serial #</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Role(s)</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Deadline</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((job) => (
                    <TableRow key={job.id}>
                      <TableCell className="font-mono text-xs">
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
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  )
}

export default WorkerHistoryDialog