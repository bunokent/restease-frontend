import { useMemo, useState } from "react"
import { useLoaderData, useNavigate, useRevalidator } from "react-router-dom"
import type { Casket, CasketRequest } from "@/types/manufacturing.type"
import CasketCatalog from "@/components/manufacturing/caskets/CasketCatalog"
import AddCasketDialog from "@/components/manufacturing/caskets/AddCasketDialog"
import RequestProductionDialog from "@/components/manufacturing/caskets/RequestProductionDialog"
import JobOrderTable from "@/components/manufacturing/job_orders/JobOrderTable"
import EditJobOrderDialog from "@/components/manufacturing/job_orders/EditJobOrderDialog"
import BulkActionsBar from "@/components/manufacturing/job_orders/BulkActionsBar"
import BulkEditDialog from "@/components/manufacturing/job_orders/BulkEditDialog"
import BulkDeleteDialog from "@/components/manufacturing/job_orders/BulkDeleteDialog"
import WorkerHistoryDialog, { type WorkerInfo } from "@/components/manufacturing/workers/WorkerHistoryDialog"
import { AdjustCasketInventoryDialog } from "@/components/inventory/caskets/AdjustCasketInventoryDialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"

// ✅ IMPORT THE CARD COMPONENTS
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

import { Factory, Layers, Clock, CheckCircle2, TrendingUp, AlertTriangle } from "lucide-react"
import { deleteJobOrder } from "@/services/manufacturing.service"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import type { WorkerOption } from "@/services/manufacturing.service"

const tabs = ["all", "pending", "carpenter_accepted", "carpented", "painter_accepted", "painted", "designer_accepted", "done"] as const
type TabValue = (typeof tabs)[number]

interface LoaderData {
  caskets: Casket[]
  jobOrders: CasketRequest[]
  carpenters: WorkerOption[]
  painters: WorkerOption[]
  designers: WorkerOption[]
}

const Index = () => {
  const { caskets, jobOrders, carpenters, painters, designers } = useLoaderData<LoaderData>()
  const navigate = useNavigate()
  const revalidator = useRevalidator()

  const [tableSearch, setTableSearch] = useState("")
  
  const [requestOpen, setRequestOpen] = useState(false)
  const [selectedCasket, setSelectedCasket] = useState<{ id: number; type: string } | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [selectedJobOrder, setSelectedJobOrder] = useState<CasketRequest | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [jobToDelete, setJobToDelete] = useState<CasketRequest | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [bulkEditOpen, setBulkEditOpen] = useState(false)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const [workerDialogOpen, setWorkerDialogOpen] = useState(false)
  const [selectedWorker, setSelectedWorker] = useState<WorkerInfo | null>(null)
  
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [casketToAdjust, setCasketToAdjust] = useState<Casket | null>(null)

  const existingTypes = useMemo(() => Array.from(new Set(caskets.filter((c) => !c.is_purchasable).map((c) => c.type))), [caskets])

  const stats = useMemo(() => {
    const totalTypes = existingTypes.length
    const totalJobs = jobOrders.length
    const pending = jobOrders.filter((j) => j.manufactured_casket?.status === "pending").length
    const inProgress = jobOrders.filter((j) => ["carpenter_accepted", "carpented", "painter_accepted", "painted", "designer_accepted"].includes(j.manufactured_casket?.status || "")).length
    const completed = jobOrders.filter((j) => j.manufactured_casket?.status === "done").length
    return { totalTypes, totalJobs, pending, inProgress, completed }
  }, [existingTypes, jobOrders])

  const allWorkers: WorkerInfo[] = useMemo(() => {
    const map = new Map<string, WorkerInfo>()
    const add = (employee: any) => {
      if (!employee || map.has(employee.id)) return
      map.set(employee.id, { id: employee.id, f_name: employee.f_name, l_name: employee.l_name, m_name: employee.m_name })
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
      all: "All", pending: "Pending", carpenter_accepted: "Carpenter Accepted", carpented: "Carpented", painter_accepted: "Painter Accepted", painted: "Painted", designer_accepted: "Designer Accepted", done: "Done",
    }
    return labels[tab]
  }

  function getJobOrdersByTab(tab: TabValue): CasketRequest[] {
    if (!jobOrders || jobOrders.length === 0) return []
    let filtered = tab === "all" ? jobOrders : jobOrders.filter((j) => j.manufactured_casket?.status === tab)
    
    if (tableSearch.trim()) {
      const term = tableSearch.toLowerCase()
      filtered = filtered.filter((jobOrder) => {
        const type = jobOrder.casket?.type?.toLowerCase() ?? ""
        const color = jobOrder.casket?.color?.toLowerCase() ?? ""
        const size = jobOrder.casket?.size?.toLowerCase() ?? ""
        const serial = jobOrder.manufactured_casket?.serial_num?.toLowerCase() ?? ""
        return type.includes(term) || color.includes(term) || size.includes(term) || serial.includes(term)
      })
    }
    return filtered
  }

  function handleRequest(casketId: number, type: string) {
    setSelectedCasket({ id: casketId, type })
    setRequestOpen(true)
  }

  function handleAdjustCasket(casket: Casket) {
    setCasketToAdjust(casket)
    setAdjustOpen(true)
  }

  function handleViewJobOrder(jobOrder: CasketRequest) {
    navigate(`job-orders/${jobOrder.id}`)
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
      toast.success(`Job order deleted`)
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

  function handleRefresh() { revalidator.revalidate() }
  function handleBulkSuccess() { setSelectedIds([]); revalidator.revalidate() }

  return (
    <div className="space-y-6 p-5">
      
      {/* ✅ USING THE SHADCN CARD COMPONENT FOR THE HEADER */}
      <Card className="overflow-hidden bg-gradient-to-br from-muted/50 via-background to-background border-none ring-1 ring-foreground/10 shadow-sm">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between pb-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="gap-1 border-muted-foreground/30 text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500" /> Manufacturing
              </Badge>
              {stats.pending > 0 && (
                <Badge variant="outline" className="gap-1 border-yellow-500/30 bg-yellow-500/10 text-yellow-600 text-xs">
                  <AlertTriangle className="h-3 w-3" /> {stats.pending} pending jobs
                </Badge>
              )}
            </div>

            <div>
              <CardDescription className="text-xs font-medium tracking-[0.2em] uppercase">
                Manage Production
              </CardDescription>
              <CardTitle className="mt-1 flex items-center gap-3 text-3xl font-bold tracking-tight">
                <Factory className="h-8 w-8 text-primary" />
                Caskets
              </CardTitle>
            </div>

            <p className="max-w-2xl text-sm text-muted-foreground">
              Browse your casket catalog, request production, and track manufacturing job orders from pending to done.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <AddCasketDialog onSuccess={handleRefresh} />
          </div>
        </CardHeader>

        <CardContent>
          {/* Unified Stats Grid */}
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
            <HeaderStat label="Total Types" value={stats.totalTypes} icon={Layers} />
            <HeaderStat label="Pending Jobs" value={stats.pending} icon={Clock} colorClass="text-yellow-500" dotClass="bg-yellow-500" />
            <HeaderStat label="In Progress" value={stats.inProgress} icon={TrendingUp} colorClass="text-orange-500" dotClass="bg-orange-500" />
            <HeaderStat label="Completed" value={stats.completed} icon={CheckCircle2} colorClass="text-green-500" dotClass="bg-green-500" />
          </div>

          <p className="mt-4 text-xs text-muted-foreground">
            Stock breakdown reflects all {stats.totalTypes} casket variants and {stats.totalJobs} total job orders.
          </p>
        </CardContent>
      </Card>

      {/* Casket Catalog */}
      <CasketCatalog
        caskets={caskets}
        jobOrders={jobOrders}
        workers={allWorkers}
        onRequest={handleRequest}
        onAdjust={handleAdjustCasket}
        onWorkerSelect={handleWorkerSelect}
        onSearch={setTableSearch}
      />

      <BulkActionsBar
        selectedCount={selectedIds.length}
        onClear={() => setSelectedIds([])}
        onBulkEdit={() => setBulkEditOpen(true)}
        onBulkDelete={() => setBulkDeleteOpen(true)}
      />

      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Job Orders</h2>
          <p className="text-xs text-muted-foreground">Track production from pending to done</p>
        </div>

        <Tabs defaultValue="all">
          <TabsList className="mb-4 flex h-auto w-full flex-wrap justify-start gap-1 bg-muted/50 p-1">
            {tabs.map((tab) => {
              const count = getJobOrdersByTab(tab).length
              return (
                <TabsTrigger key={tab} value={tab} className="data-[state=active]:bg-background">
                  {getTabLabel(tab)}
                  <Badge variant={count > 0 ? "default" : "secondary"} className="ml-2 h-5 min-w-5 px-1.5 text-[10px]">{count}</Badge>
                </TabsTrigger>
              )
            })}
          </TabsList>
          {tabs.map((tab) => (
            <TabsContent key={tab} value={tab}>
              <JobOrderTable jobOrders={getJobOrdersByTab(tab)} selectedIds={selectedIds} onSelectionChange={setSelectedIds} onView={handleViewJobOrder} onEdit={handleEdit} onDelete={handleDelete} />
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {/* Modals */}
      {selectedCasket && <RequestProductionDialog open={requestOpen} onOpenChange={setRequestOpen} casketId={selectedCasket.id} casketLabel={selectedCasket.type} carpenters={carpenters} painters={painters} designers={designers} onSuccess={handleRefresh} />}
      {selectedJobOrder && <EditJobOrderDialog open={editOpen} onOpenChange={setEditOpen} jobOrder={selectedJobOrder} onSuccess={handleRefresh} />}
      
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Delete Job Order?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Are you sure you want to delete <span className="font-mono font-semibold text-foreground">{jobToDelete?.manufactured_casket?.serial_num ?? "this job"}</span>? This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} className="cursor-pointer">Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={isDeleting} className="cursor-pointer">{isDeleting ? "Deleting..." : "Delete"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BulkEditDialog open={bulkEditOpen} onOpenChange={setBulkEditOpen} selectedIds={selectedIds} onSuccess={handleBulkSuccess} />
      <BulkDeleteDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen} selectedIds={selectedIds} onSuccess={handleBulkSuccess} />
      <WorkerHistoryDialog open={workerDialogOpen} onOpenChange={setWorkerDialogOpen} worker={selectedWorker} jobOrders={jobOrders} />

      {casketToAdjust && <AdjustCasketInventoryDialog open={adjustOpen} setOpen={setAdjustOpen} currentCasket={casketToAdjust as React.ComponentProps<typeof AdjustCasketInventoryDialog>["currentCasket"]} />}
    </div>
  )
}

// ✅ Sub-component for the Stat Boxes
function HeaderStat({ 
  label, 
  value, 
  icon: Icon,
  colorClass = "text-foreground",
  dotClass
}: { 
  label: string; 
  value: number; 
  icon: React.ComponentType<{ className?: string }>;
  colorClass?: string;
  dotClass?: string;
}) {
  return (
    <div className="bg-background p-4 sm:p-5">
      <div className="flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <div className="mt-2 flex items-center gap-2">
        {dotClass && <span className={`h-2 w-2 rounded-full ${dotClass}`} />}
        <p className={`text-xl font-bold ${colorClass}`}>{value}</p>
      </div>
    </div>
  )
}

export default Index