import { useLoaderData, useRevalidator } from "react-router-dom"
import { useState } from "react"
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
import { CheckCircle2, Clock, Palette } from "lucide-react"
import type { CasketRequest } from "@/types/manufacturing.type"
import {
  acceptDesignJob,
  designJob,
} from "@/services/manufacturing.service"
import { useAuth } from "@/contexts/AuthContext"
import { ImagePicker } from "@/components/ui/imagePicker"

const Jobs = () => {
  const jobs = useLoaderData<CasketRequest[]>() ?? []
  const revalidator = useRevalidator()
  const { user } = useAuth()
  const [processing, setProcessing] = useState<number | null>(null)

  const employeeId = user?.employee?.id

  const pendingJobs = jobs.filter(
    (j) => j.manufactured_casket?.status === "painted"
  )
  const inProgressJobs = jobs.filter(
    (j) => j.manufactured_casket?.status === "designer_accepted"
  )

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

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">
            Pending
            <Badge variant="secondary">{pendingJobs.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="in-progress">
            In Progress
            <Badge variant="default">{inProgressJobs.length}</Badge>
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
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {jobs.map((job) => {
        const mc = job.manufactured_casket
        const isUploading = uploadingJobId === job.id

        return (
          <Card key={job.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="font-mono text-base">
                  {mc?.serial_num ?? "—"}
                </CardTitle>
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