import { useLoaderData, useRevalidator, useSearchParams } from "react-router-dom"
import { useMemo, useState } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CheckCircle2, Clock, Palette, Search, Eye } from "lucide-react"
import { Input } from "@/components/ui/input"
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
import type { CasketRequest } from "@/types/manufacturing.type"
import {
  acceptDesignJob,
  designJob,
} from "@/services/manufacturing.service"
import { useAuth } from "@/contexts/AuthContext"
import { ImagePicker } from "@/components/ui/imagePicker"
import JobOrderDetails from "@/components/manufacturing/job_orders/JobOrderDetails"
import { DateRangeFilter } from "@/components/manufacturing/DateRangeFilter"

const Jobs = () => {
  const jobs = useLoaderData<CasketRequest[]>() ?? []
  const revalidator = useRevalidator()
  const { user } = useAuth()
  const [processing, setProcessing] = useState<number | null>(null)
  const [search, setSearch] = useState("")
  const [selectedJob, setSelectedJob] = useState<CasketRequest | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)

  const [searchParams, setSearchParams] = useSearchParams()
  const from = searchParams.get("from") ?? ""
  const to = searchParams.get("to") ?? ""
  const tab = searchParams.get("tab") ?? "pending"

  const employeeId = user?.employee?.id

  const pendingJobs = jobs
    .filter(
      (j) => j.manufactured_casket?.status === "painted"
    )
    .sort((a, b) => (b.is_urgent ? 1 : 0) - (a.is_urgent ? 1 : 0))
  const inProgressJobs = jobs.filter(
    (j) => j.manufactured_casket?.status === "designer_accepted"
  )
  const completedJobs = jobs.filter(
    (j) => j.manufactured_casket?.designed
  )

  const stats = useMemo(() => {
    const completed = jobs.filter(
      (j) => j.manufactured_casket?.designed
    ).length
    const inProgress = jobs.filter(
      (j) => j.manufactured_casket?.status === "designer_accepted"
    ).length
    return { completed, inProgress }
  }, [jobs])

  const isInDateRange = (dateStr: string | undefined) => {
    if (!dateStr || (!from && !to)) return true
    const jobDate = new Date(dateStr)
    const fromDate = from ? new Date(from) : null
    const toDate = to ? new Date(to) : null
    if (fromDate) toDate?.setHours(23, 59, 59, 999)
    if (fromDate && jobDate < fromDate) return false
    if (toDate && jobDate > toDate) return false
    return true
  }

  const filtered = useMemo(() => {
    const term = search.toLowerCase()
    return completedJobs.filter((job) => {
      if (!isInDateRange(job.manufactured_casket?.designed)) return false
      if (!search.trim()) return true
      const serial = job.manufactured_casket?.serial_num?.toLowerCase() ?? ""
      const type = job.casket?.type?.toLowerCase() ?? ""
      const color = job.casket?.color?.toLowerCase() ?? ""
      const size = job.casket?.size?.toLowerCase() ?? ""
      return serial.includes(term) || type.includes(term) || color.includes(term) || size.includes(term)
    })
  }, [completedJobs, search, from, to])

  async function handleAccept(jobId: number) {
    if (!employeeId) {
      toast.error("Employee not found.")
      return
    }
    try {
      setProcessing(jobId)
      await acceptDesignJob(jobId, { designer_id: employeeId })
      toast.success("Job accepted! You can now start designing.")
      revalidator.revalidate()
    } catch (error) {
      const err = error as AxiosError<{ message?: string }>
      toast.error(err.response?.data?.message || "Failed to accept job.")
    } finally {
      setProcessing(null)
    }
  }

  async function handleDone(jobId: number, formData?: FormData) {
    if (!employeeId) {
      toast.error("Employee not found.")
      return
    }
    if (!formData) {
      toast.error("Please upload a photo of your finished work.")
      return
    }
    try {
      setProcessing(jobId)
      formData.append("designer_id", employeeId)
      await designJob(jobId, formData)
      toast.success("Marked as designed!")
      revalidator.revalidate()
    } catch (error) {
      const err = error as AxiosError<{ message?: string }>
      toast.error(err.response?.data?.message || "Failed to mark as done.")
    } finally {
      setProcessing(null)
    }
  }

  return (
    <div className="space-y-6 p-5">
      <div>
        <h1 className="text-2xl font-bold">My Jobs</h1>
        <p className="text-sm text-muted-foreground">
          Accept and complete design jobs.
        </p>
      </div>

      <Tabs value={tab} onValueChange={(value) => {
        setSearchParams({ ...Object.fromEntries(searchParams.entries()), tab: value })
      }}>
        <TabsList>
          <TabsTrigger value="pending">
            Pending
            <Badge variant="secondary">{pendingJobs.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="in-progress">
            In Progress
            <Badge variant="default">{inProgressJobs.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="history">
            History
            <Badge variant="outline">{stats.completed}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-4">
          <JobsGrid
            jobs={pendingJobs}
            emptyMessage="No pending jobs available."
            buttonLabel="Accept Job"
            buttonIcon={<CheckCircle2 className="h-4 w-4" />}
            onAction={handleAccept}
            processing={processing}
            isDoneState={false}
          />
        </TabsContent>

        <TabsContent value="in-progress" className="mt-4">
          <JobsGrid
            jobs={inProgressJobs}
            emptyMessage="No jobs in progress."
            buttonLabel="Mark as Designed"
            buttonIcon={<Palette className="h-4 w-4" />}
            onAction={handleDone}
            processing={processing}
            isDoneState={true} 
          />
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold">My Design History</h1>
              <p className="text-sm text-muted-foreground">
                All caskets you have designed.
              </p>
            </div>

            <DateRangeFilter searchParams={searchParams} setSearchParams={setSearchParams} />

            <div className="grid gap-4 sm:grid-cols-2">
              <Card>
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10 text-green-500">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats.completed}</p>
                    <p className="text-xs text-muted-foreground">Designed</p>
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

            <div className="relative w-full max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by serial #, type, color, or size..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Serial #</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Color</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Designed At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground">
                        {search ? `No results for "${search}"` : "No history in this date range."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((job) => {
                      const mc = job.manufactured_casket
                      return (
                        <TableRow key={job.id}>
                          <TableCell className="font-mono font-medium">{mc?.serial_num ?? "—"}</TableCell>
                          <TableCell>{job.casket?.type ?? "—"}</TableCell>
                          <TableCell>{job.casket?.color ?? "—"}</TableCell>
                          <TableCell>{job.casket?.size ?? "—"}</TableCell>
                          <TableCell><Badge variant="outline">{mc?.status ?? "—"}</Badge></TableCell>
                          <TableCell className="text-xs">
                            {mc?.designed ? new Date(mc.designed).toLocaleString() : "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button size="icon" variant="outline" className="cursor-pointer"
                              onClick={() => { setSelectedJob(job); setDetailsOpen(true) }}>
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

            <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
              {/* ✅ Increased width so images have room */}
              <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
                <DialogHeader>
                  <DialogTitle>Job Order {selectedJob?.manufactured_casket?.serial_num ?? ""}</DialogTitle>
                </DialogHeader>
                {selectedJob && <JobOrderDetails jobOrder={selectedJob} />}
              </DialogContent>
            </Dialog>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

interface JobsGridProps {
  jobs: CasketRequest[]
  emptyMessage: string
  buttonLabel: string
  buttonIcon: React.ReactNode
  onAction: (jobId: number, formData?: FormData) => void
  processing: number | null
  isDoneState?: boolean 
}

function JobsGrid({
  jobs,
  emptyMessage,
  buttonLabel,
  buttonIcon,
  onAction,
  processing,
  isDoneState = false,
}: JobsGridProps) {
  const [uploadingJobId, setUploadingJobId] = useState<number | null>(null)
  const [image, setImage] = useState<File | null>(null)

  if (jobs.length === 0) {
    return (
      <div className="rounded-md border py-12 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    )
  }

  const handleSubmit = (jobId: number) => {
    if (isDoneState && !image) {
      toast.error("Please upload a photo of your finished work.")
      return
    }
    if (isDoneState) {
      const formData = new FormData()
      formData.append("image", image!)
      
      // ✅ Reset UI immediately after submit
      setUploadingJobId(null)
      setImage(null)
      
      onAction(jobId, formData)
    } else {
      onAction(jobId)
    }
  }

  return (
    <div className="grid align-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {jobs.map((job) => {
        const mc = job.manufactured_casket
        const isUploading = uploadingJobId === job.id

        return (
          <Card key={job.id} className="align-self-start min-h-auto" style={{ alignSelf: 'start' }}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CardTitle className="font-mono text-base">
                    {mc?.serial_num ?? "—"}
                  </CardTitle>
                  {job.is_urgent && (
                    <Badge variant="destructive" className="text-xs">URGENT</Badge>
                  )}
                </div>
                <Badge variant="outline">{mc?.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <span className="font-medium">{job.casket?.type ?? "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Color</span>
                  <span className="font-medium">{job.casket?.color ?? "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Size</span>
                  <span className="font-medium">{job.casket?.size ?? "—"}</span>
                </div>
              </div>

              {(job.custom_size || job.custom_color) && (
                <div className="border-t pt-3">
                  <p className="mb-1 text-xs font-semibold text-muted-foreground">
                    Custom Requests
                  </p>
                  {job.custom_size && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Size</span>
                      <span>{job.custom_size}</span>
                    </div>
                  )}
                  {job.custom_color && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Color</span>
                      <span>{job.custom_color}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-2 rounded-md bg-muted/50 px-2 py-1.5 text-xs">
                <Clock className="h-3 w-3" />
                <span className="text-muted-foreground">Deadline:</span>
                <span className="font-medium">{job.deadline ?? "—"}</span>
              </div>

              {!isUploading ? (
                <Button
                  className="w-full cursor-pointer"
                  onClick={() => {
                    if (isDoneState) {
                      setUploadingJobId(job.id)
                      setImage(null)
                    } else {
                      onAction(job.id)
                    }
                  }}
                  disabled={processing === job.id}
                >
                  {buttonIcon}
                  <span className="ml-2">
                    {processing === job.id ? "Processing..." : buttonLabel}
                  </span>
                </Button>
              ) : (
                <div className="border-t pt-3 mt-3">
                  <p className="text-xs font-medium text-destructive mb-2">
                    Proof of completion is required *
                  </p>
                  <ImagePicker value={image} onChange={setImage} />
                  <div className="flex gap-2 pt-2 mt-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setUploadingJobId(null)
                        setImage(null)
                      }}
                      disabled={processing === job.id}
                    >
                      Cancel
                    </Button>
                    <Button
                      className="flex-1"
                      onClick={() => handleSubmit(job.id)}
                      disabled={!image || processing === job.id}
                    >
                      {processing === job.id ? "Saving..." : "Submit"}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

export default Jobs
