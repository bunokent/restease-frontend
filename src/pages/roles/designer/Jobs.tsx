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

const Jobs = () => {
  const jobs = useLoaderData<CasketRequest[]>() ?? []
  const revalidator = useRevalidator()
  const { user } = useAuth()
  const [processing, setProcessing] = useState<number | null>(null)

  const employeeId = user?.employee?.id

  // Pending = painted (waiting for designer to accept)
  const pendingJobs = jobs.filter(
    (j) => j.manufactured_casket?.status === "painted"
  )

  // In Progress = designer_accepted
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

  async function handleDone(jobId: number) {
    if (!employeeId) {
      toast.error("Employee not found.")
      return
    }
    try {
      setProcessing(jobId)
      await designJob(jobId, { designer_id: employeeId })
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
  onAction: (jobId: number) => void
  processing: number | null
}

function JobsGrid({
  jobs,
  emptyMessage,
  buttonLabel,
  buttonIcon,
  onAction,
  processing,
}: JobsGridProps) {
  if (jobs.length === 0) {
    return (
      <div className="rounded-md border py-12 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {jobs.map((job) => {
        const mc = job.manufactured_casket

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

              <Button
                className="w-full cursor-pointer"
                onClick={() => onAction(job.id)}
                disabled={processing === job.id}
              >
                {buttonIcon}
                <span className="ml-2">
                  {processing === job.id ? "Processing..." : buttonLabel}
                </span>
              </Button>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

export default Jobs