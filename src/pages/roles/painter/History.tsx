import { useMemo, useState } from "react"
import { useLoaderData } from "react-router-dom"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Paintbrush, Search, CheckCircle2, Clock, Eye } from "lucide-react"
import type { CasketRequest } from "@/types/manufacturing.type"
import JobOrderDetails from "@/components/manufacturing/job_orders/JobOrderDetails"

const History = () => {
  const jobs = useLoaderData<CasketRequest[]>() ?? []

  const [search, setSearch] = useState("")
  const [selectedJob, setSelectedJob] = useState<CasketRequest | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)

  const stats = useMemo(() => {
    const total = jobs.length
    const completed = jobs.filter(
      (j) => j.manufactured_casket?.painted
    ).length
    const inProgress = jobs.filter(
      (j) => j.manufactured_casket?.status === "painter_accepted"
    ).length

    return { total, completed, inProgress }
  }, [jobs])

  const filtered = useMemo(() => {
    if (!search.trim()) return jobs
    const term = search.toLowerCase()

    return jobs.filter((job) => {
      const serial = job.manufactured_casket?.serial_num?.toLowerCase() ?? ""
      const type = job.casket?.type?.toLowerCase() ?? ""
      const color = job.casket?.color?.toLowerCase() ?? ""
      const size = job.casket?.size?.toLowerCase() ?? ""

      return (
        serial.includes(term) ||
        type.includes(term) ||
        color.includes(term) ||
        size.includes(term)
      )
    })
  }, [jobs, search])

  function handleView(job: CasketRequest) {
    setSelectedJob(job)
    setDetailsOpen(true)
  }

  return (
    <div className="space-y-6 p-5">
      <div>
        <h1 className="text-2xl font-bold">My Painting History</h1>
        <p className="text-sm text-muted-foreground">
          All caskets you have painted.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10 text-blue-500">
              <Paintbrush className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.total}</p>
              <p className="text-xs text-muted-foreground">Total Assigned</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10 text-green-500">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.completed}</p>
              <p className="text-xs text-muted-foreground">Painted</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-yellow-500/10 text-yellow-500">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.inProgress}</p>
              <p className="text-xs text-muted-foreground">In Progress</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative w-full max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by serial #, type, color, or size..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Serial #</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Color</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Painted At</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center text-muted-foreground"
                >
                  {search ? `No results for "${search}"` : "No history yet."}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((job) => {
                const mc = job.manufactured_casket

                return (
                  <TableRow key={job.id}>
                    <TableCell className="font-mono font-medium">
                      {mc?.serial_num ?? "—"}
                    </TableCell>
                    <TableCell>{job.casket?.type ?? "—"}</TableCell>
                    <TableCell>{job.casket?.color ?? "—"}</TableCell>
                    <TableCell>{job.casket?.size ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{mc?.status ?? "—"}</Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {mc?.painted
                        ? new Date(mc.painted).toLocaleString()
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="icon"
                        variant="outline"
                        className="cursor-pointer"
                        onClick={() => handleView(job)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              Job Order {selectedJob?.manufactured_casket?.serial_num ?? ""}
            </DialogTitle>
          </DialogHeader>
          {selectedJob && <JobOrderDetails jobOrder={selectedJob} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default History