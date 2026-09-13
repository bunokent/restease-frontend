import { useMemo, useState } from "react"
import { useLoaderData, useNavigate, useRevalidator } from "react-router-dom"
import type { Casket, CasketRequest } from "@/types/manufacturing.type"
import ManufacturingSearch from "@/components/manufacturing/ManufacturingSearch"
import AddCasketDialog from "@/components/manufacturing/caskets/AddCasketDialog"
import RequestProductionDialog from "@/components/manufacturing/caskets/RequestProductionDialog"
import JobOrderTable from "@/components/manufacturing/job_orders/JobOrderTable"
import EditJobOrderDialog from "@/components/manufacturing/job_orders/EditJobOrderDialog"
import BulkActionsBar from "@/components/manufacturing/job_orders/BulkActionsBar"
import BulkEditDialog from "@/components/manufacturing/job_orders/BulkEditDialog"
import BulkDeleteDialog from "@/components/manufacturing/job_orders/BulkDeleteDialog"
import WorkerHistoryDialog, {
  type WorkerInfo,
} from "@/components/manufacturing/workers/WorkerHistoryDialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Package,
  Layers,
  Clock,
  CheckCircle2,
  TrendingUp,
} from "lucide-react"
import { deleteJobOrder } from "@/services/manufacturing.service"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import type { WorkerOption } from "@/services/manufacturing.service"

const tabs = [
  "all",
  "pending",
  "carpenter_accepted",
  "carpented",
  "painter_accepted",
  "painted",
  "designer_accepted",
  "done",
] as const

type TabValue = (typeof tabs)[number]

interface LoaderData {
  caskets: Casket[]
  jobOrders: CasketRequest[]
  carpenters: WorkerOption[]
  painters: WorkerOption[]
  designers: WorkerOption[]
}

const Index = () => {
  const { caskets, jobOrders, carpenters, painters, designers } =
    useLoaderData<LoaderData>()

  const navigate = useNavigate()
  const revalidator = useRevalidator()

  const [tableSearch, setTableSearch] = useState("")
  const [requestOpen, setRequestOpen] = useState(false)
  const [selectedCasket, setSelectedCasket] = useState<{
    id: number
    type: string
  } | null>(null)

  const [editOpen, setEditOpen] = useState(false)
  const [selectedJobOrder, setSelectedJobOrder] = useState<CasketRequest | null>(
    null
  )

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [jobToDelete, setJobToDelete] = useState<CasketRequest | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [bulkEditOpen, setBulkEditOpen] = useState(false)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)

  const [workerDialogOpen, setWorkerDialogOpen] = useState(false)
  const [selectedWorker, setSelectedWorker] = useState<WorkerInfo | null>(null)

  const existingTypes = useMemo(
    () => Array.from(new Set(caskets.map((c) => c.type))),
    [caskets]
  )

  // Dashboard stats
  const stats = useMemo(() => {
    const totalTypes = existingTypes.length
    const totalJobs = jobOrders.length

    const pending = jobOrders.filter(
      (j) => j.manufactured_casket?.status === "pending"
    ).length

    const inProgress = jobOrders.filter((j) => {
      const s = j.manufactured_casket?.status
      return (
        s === "carpenter_accepted" ||
        s === "carpented" ||
        s === "painter_accepted" ||
        s === "painted" ||
        s === "designer_accepted"
      )
    }).length

    const completed = jobOrders.filter(
      (j) => j.manufactured_casket?.status === "done"
    ).length

    return { totalTypes, totalJobs, pending, inProgress, completed }
  }, [existingTypes, jobOrders])

  const allWorkers: WorkerInfo[] = useMemo(() => {
    const map = new Map<string, WorkerInfo>()

    const add = (employee: any) => {
      if (!employee || map.has(employee.id)) return
      map.set(employee.id, {
        id: employee.id,
        f_name: employee.f_name,
        l_name: employee.l_name,
        m_name: employee.m_name,
      })
    }

    jobOrders.forEach((job) => {
      add(job.manufactured_casket?.carpenter)
      add(job.manufactured_casket?.painter)
      add(job.manufactured_casket?.designer)
    })

    return Array.from(map.values())
  }, [jobOrders])

  function getTabLabel(tab: TabValue): string {
    const labels: Record<TabValue, string> = {
      all: "All",
      pending: "Pending",
      carpenter_accepted: "Carpenter Accepted",
      carpented: "Carpented",
      painter_accepted: "Painter Accepted",
      painted: "Painted",
      designer_accepted: "Designer Accepted",
      done: "Done",
    }
    return labels[tab]
  }

  function getJobOrdersByTab(tab: TabValue): CasketRequest[] {
    if (!jobOrders || jobOrders.length === 0) return []

    let filtered: CasketRequest[]
    if (tab === "all") {
      filtered = jobOrders
    } else {
      filtered = jobOrders.filter(
        (j) => j.manufactured_casket?.status === tab
      )
    }

    if (tableSearch.trim()) {
      const term = tableSearch.toLowerCase()
      filtered = filtered.filter((jobOrder) => {
        const type = jobOrder.casket?.type?.toLowerCase() ?? ""
        const color = jobOrder.casket?.color?.toLowerCase() ?? ""
        const size = jobOrder.casket?.size?.toLowerCase() ?? ""
        const serial =
          jobOrder.manufactured_casket?.serial_num?.toLowerCase() ?? ""
        return (
          type.includes(term) ||
          color.includes(term) ||
          size.includes(term) ||
          serial.includes(term)
        )
      })
    }

    return filtered
  }

  function handleRequest(casketId: number, type: string) {
    setSelectedCasket({ id: casketId, type })
    setRequestOpen(true)
  }

  function handleView(jobOrder: CasketRequest) {
    navigate(`${jobOrder.id}`)
  }

  function handleEdit(jobOrder: CasketRequest) {
    setSelectedJobOrder(jobOrder)
    setEditOpen(true)
  }

  function handleDelete(jobOrder: CasketRequest) {
    setJobToDelete(jobOrder)
    setDeleteOpen(true)
  }

  function handleWorkerSelect(worker: WorkerInfo) {
    setSelectedWorker(worker)
    setWorkerDialogOpen(true)
  }

  async function confirmDelete() {
    if (!jobToDelete) return
    try {
      setIsDeleting(true)
      await deleteJobOrder(jobToDelete.id)
      toast.success(
        `Job order ${jobToDelete.manufactured_casket?.serial_num ?? ""} deleted`
      )
      setDeleteOpen(false)
      setJobToDelete(null)
      revalidator.revalidate()
    } catch (error) {
      const err = error as AxiosError<{ message?: string }>
      toast.error(err.response?.data?.message || "Failed to delete job order")
    } finally {
      setIsDeleting(false)
    }
  }

  function handleRequestSuccess() {
    revalidator.revalidate()
  }

  function handleCasketSuccess() {
    revalidator.revalidate()
  }

  function handleBulkSuccess() {
    setSelectedIds([])
    revalidator.revalidate()
  }

  return (
    <div className="space-y-6 p-5">
      {/* ✅ Actions only (header text removed) */}
      <div className="flex justify-end">
        <AddCasketDialog
          existingTypes={existingTypes}
          onSuccess={handleCasketSuccess}
        />
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-500">
              <Package className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold leading-none">
                {stats.totalTypes}
              </p>
              <p className="mt-1 truncate text-[11px] text-muted-foreground">
                Casket Types
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-500/10 text-purple-500">
              <Layers className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold leading-none">
                {stats.totalJobs}
              </p>
              <p className="mt-1 truncate text-[11px] text-muted-foreground">
                Total Job Orders
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-yellow-500">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yellow-500/10 text-yellow-500">
              <Clock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold leading-none">
                {stats.pending}
              </p>
              <p className="mt-1 truncate text-[11px] text-muted-foreground">
                Pending Jobs
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-orange-500">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold leading-none">
                {stats.inProgress}
              </p>
              <p className="mt-1 truncate text-[11px] text-muted-foreground">
                In Progress
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-2 border-l-4 border-l-green-500 sm:col-span-1">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-500/10 text-green-500">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold leading-none">
                {stats.completed}
              </p>
              <p className="mt-1 truncate text-[11px] text-muted-foreground">
                Completed
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <ManufacturingSearch
        caskets={caskets}
        jobOrders={jobOrders}
        workers={allWorkers}
        onRequest={handleRequest}
        onWorkerSelect={handleWorkerSelect}
        onSearch={setTableSearch}
      />

      {/* Bulk Actions Bar */}
      <BulkActionsBar
        selectedCount={selectedIds.length}
        onClear={() => setSelectedIds([])}
        onBulkEdit={() => setBulkEditOpen(true)}
        onBulkDelete={() => setBulkDeleteOpen(true)}
      />

      {/* Job Orders Table */}
      <div>
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Job Orders</h2>
          <p className="text-xs text-muted-foreground">
            Track production from pending to done
          </p>
        </div>

        <Tabs defaultValue="all">
          <TabsList className="mb-4 flex h-auto w-full flex-wrap justify-start gap-1 bg-muted/50 p-1">
            {tabs.map((tab) => {
              const count = getJobOrdersByTab(tab).length
              return (
                <TabsTrigger
                  key={tab}
                  value={tab}
                  className="data-[state=active]:bg-background"
                >
                  {getTabLabel(tab)}
                  <Badge
                    variant={count > 0 ? "default" : "secondary"}
                    className="ml-2 h-5 min-w-5 px-1.5 text-[10px]"
                  >
                    {count}
                  </Badge>
                </TabsTrigger>
              )
            })}
          </TabsList>

          {tabs.map((tab) => (
            <TabsContent key={tab} value={tab}>
              <JobOrderTable
                jobOrders={getJobOrdersByTab(tab)}
                selectedIds={selectedIds}
                onSelectionChange={setSelectedIds}
                onView={handleView}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {/* Request Production Dialog */}
      {selectedCasket && (
        <RequestProductionDialog
          open={requestOpen}
          onOpenChange={setRequestOpen}
          casketId={selectedCasket.id}
          casketLabel={selectedCasket.type}
          carpenters={carpenters}
          painters={painters}
          designers={designers}
          onSuccess={handleRequestSuccess}
        />
      )}

      {/* Edit Job Order Dialog */}
      {selectedJobOrder && (
        <EditJobOrderDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          jobOrder={selectedJobOrder}
          onSuccess={handleRequestSuccess}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Job Order?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete{" "}
            <span className="font-mono font-semibold text-foreground">
              {jobToDelete?.manufactured_casket?.serial_num ?? "this job"}
            </span>
            ? This action cannot be undone.
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={isDeleting}
              className="cursor-pointer"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Edit Dialog */}
      <BulkEditDialog
        open={bulkEditOpen}
        onOpenChange={setBulkEditOpen}
        selectedIds={selectedIds}
        onSuccess={handleBulkSuccess}
      />

      {/* Bulk Delete Dialog */}
      <BulkDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        selectedIds={selectedIds}
        onSuccess={handleBulkSuccess}
      />

      {/* Worker History Dialog */}
      <WorkerHistoryDialog
        open={workerDialogOpen}
        onOpenChange={setWorkerDialogOpen}
        worker={selectedWorker}
        jobOrders={jobOrders}
      />
    </div>
  )
}

export default Index