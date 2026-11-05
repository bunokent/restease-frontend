import { useState } from "react"
import {
  useLoaderData,
  useNavigate,
  useRevalidator,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"
import {
  fetchCreditDeliveries,
  fetchPaymentBatches,
  fetchPurchasePayments,
  fetchSupplierNames,
  fetchUnbatchedCredits,
  markPaymentBatchClosed,
} from "@/services/purchasing.service.ts"
import type {
  Delivery,
  DeliveryPagination,
  Invoice,
  InvoicePagination,
  PaymentBatch,
  PaymentBatchPagination,
  PurchaseOrder,
  PurchasePaymentPagination,
  SupplierOption,
} from "@/types/purchasing.type.ts"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  CreditCard,
  PhilippinePeso,
  CheckCircle2,
  Clock,
  ShoppingCart,
  CalendarRange,
  CalendarPlus,
  CircleDollarSign,
  Wallet,
  Boxes,
  Layers,
  Loader2,
  Truck,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { PurchasePaymentTable } from "@/components/purchasing/purchase_payments/PurchasePaymentTable"
import { RecordPaymentDialog } from "@/components/purchasing/purchase_payments/RecordPaymentDialog"
import RecordPurchaseOrderPaymentDialog from "@/components/purchasing/purchase_payments/RecordPurchaseOrderPaymentDialog"
import RecordInvoiceDialog from "@/components/purchasing/purchase_payments/RecordInvoiceDialog"
import InvoiceViewDialog from "@/components/purchasing/purchase_payments/InvoiceViewDialog"
import { CreditDeliveriesTable } from "@/components/purchasing/purchase_payments/CreditDeliveriesTable"
import { PaymentBatchTable } from "@/components/purchasing/purchase_payments/PaymentBatchTable"
import { UnbatchedCreditTable } from "@/components/purchasing/purchase_payments/UnbatchedCreditTable"
import { CreatePaymentBatchDialog } from "@/components/purchasing/purchase_payments/CreatePaymentBatchDialog"

interface PurchasePaymentsLoaderData {
  payments: PurchasePaymentPagination | null
  batches: PaymentBatchPagination | null
  unbatched: InvoicePagination | null
  creditDeliveries: DeliveryPagination | null
  suppliers: SupplierOption[]
}

// eslint-disable-next-line react-refresh/only-export-components
export const purchasePaymentsLoader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const url = new URL(request.url)
    const status = url.searchParams.get("status") ?? "all"
    const search = url.searchParams.get("search") ?? ""
    const year = url.searchParams.get("year") ?? "all"
    const month = url.searchParams.get("month") ?? "all"
    const page = url.searchParams.get("page") ?? "1"
    const batchSearch = url.searchParams.get("batch_search") ?? ""
    const batchStatus = url.searchParams.get("batch_status") ?? "all"
    const batchPage = url.searchParams.get("batch_page") ?? "1"
    const unbatchedSearch = url.searchParams.get("unbatched_search") ?? ""
    const unbatchedPage = url.searchParams.get("unbatched_page") ?? "1"
    const creditSearch = url.searchParams.get("credit_search") ?? ""
    const creditFilter = url.searchParams.get("credit_filter") ?? "all"
    const creditPage = url.searchParams.get("credit_page") ?? "1"

    const [
      paymentsResponse,
      batchesResponse,
      unbatchedResponse,
      creditDeliveriesResponse,
      suppliersResponse,
    ] = await Promise.all([
      fetchPurchasePayments({
        payment_terms: "on_purchase",
        status,
        search,
        year,
        month,
        page,
      }),
      fetchPaymentBatches({
        search: batchSearch,
        status: batchStatus,
        page: batchPage,
      }),
      fetchUnbatchedCredits({
        search: unbatchedSearch,
        page: unbatchedPage,
      }),
      fetchCreditDeliveries({
        search: creditSearch,
        filter: creditFilter,
        page: creditPage,
      }),
      fetchSupplierNames(),
    ])

    return {
      payments: (paymentsResponse?.data ?? null) as PurchasePaymentPagination | null,
      batches: (batchesResponse?.data ?? null) as PaymentBatchPagination | null,
      unbatched: (unbatchedResponse?.data ?? null) as InvoicePagination | null,
      creditDeliveries: (creditDeliveriesResponse?.data ?? null) as DeliveryPagination | null,
      suppliers: (suppliersResponse?.data ?? []) as SupplierOption[],
    } satisfies PurchasePaymentsLoaderData
  } catch (error) {
    console.error(error)
    return null
  }
}

const PurchasePaymentsIndex = () => {
  const data = useLoaderData<PurchasePaymentsLoaderData | null>()
  const navigate = useNavigate()
  const revalidator = useRevalidator()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()

  // Credit invoices are now handled by both the property custodian and the
  // administrator, so the credit workspace is visible to every purchaser.
  const canSeeCredit = !!user
  const isAdmin = user?.active_role === "admin"
  // Administrators land straight on the credit batches they settle; the
  // property custodian keeps the pay-on-purchase landing they are used to.
  const activeTab = canSeeCredit
    ? (searchParams.get("tab") ?? (isAdmin ? "credit" : "on_purchase"))
    : "on_purchase"
  const activeStatus = searchParams.get("status") ?? "all"
  const searchParam = searchParams.get("search") ?? ""
  const activeYear = searchParams.get("year") ?? "all"
  const activeMonth = searchParams.get("month") ?? "all"
  const activeBatchStatus = searchParams.get("batch_status") ?? "all"
  const batchSearchParam = searchParams.get("batch_search") ?? ""
  // The credit workspace is batches-only for administrators; the custodian
  // still gets the deliveries / batches / unbatched switcher.
  const activeCreditView = isAdmin
    ? "batches"
    : (searchParams.get("credit_view") ?? "deliveries")
  const unbatchedSearchParam = searchParams.get("unbatched_search") ?? ""
  const creditSearchParam = searchParams.get("credit_search") ?? ""
  const activeCreditFilter = searchParams.get("credit_filter") ?? "all"

  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null)
  const [openPaymentDialog, setOpenPaymentDialog] = useState<boolean>(false)
  const [openBatchDialog, setOpenBatchDialog] = useState<boolean>(false)

  const [selectedBatch, setSelectedBatch] = useState<PaymentBatch | null>(null)
  const [openBatchPayment, setOpenBatchPayment] = useState<boolean>(false)
  const [confirmBatch, setConfirmBatch] = useState<PaymentBatch | null>(null)
  const [isClosingBatch, setIsClosingBatch] = useState<boolean>(false)

  const [creditDelivery, setCreditDelivery] = useState<Delivery | null>(null)
  const [openInvoiceDialog, setOpenInvoiceDialog] = useState<boolean>(false)
  const [viewInvoiceId, setViewInvoiceId] = useState<string | null>(null)

  const refresh = () => revalidator.revalidate()

  const updateSearchParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "" || value === "all") {
        params.delete(key)
      } else {
        params.set(key, value)
      }
    })
    navigate(`?${params.toString()}`)
  }

  const handleTabChange = (tab: string) => {
    updateSearchParams({ tab, page: null, batch_page: null })
  }

  const handleStatusChange = (status: string | null) => {
    updateSearchParams({ status: status === "all" ? null : status, page: null })
  }

  const handleYearChange = (year: string | null) => {
    updateSearchParams({ year: year === "all" ? null : year, page: null })
  }

  const handleMonthChange = (month: string | null) => {
    updateSearchParams({ month: month === "all" ? null : month, page: null })
  }

  const handleSearch = (term: string) => {
    updateSearchParams({ search: term || null, page: null })
  }

  const handlePageChange = (pageUrl: string | null) => {
    if (!pageUrl) return
    const url = new URL(pageUrl, window.location.origin)
    const pageNum = url.searchParams.get("page")
    updateSearchParams({ page: pageNum })
  }

  const handleBatchStatusChange = (status: string | null) => {
    updateSearchParams({
      batch_status: status === "all" ? null : status,
      batch_page: null,
    })
  }

  const handleBatchSearch = (term: string) => {
    updateSearchParams({ batch_search: term || null, batch_page: null })
  }

  const handleBatchPageChange = (pageUrl: string | null) => {
    if (!pageUrl) return
    const url = new URL(pageUrl, window.location.origin)
    const pageNum = url.searchParams.get("page")
    updateSearchParams({ batch_page: pageNum })
  }

  const handleCreditViewChange = (view: string) => {
    updateSearchParams({ credit_view: view === "deliveries" ? null : view })
  }

  const handleCreditSearch = (term: string) => {
    updateSearchParams({ credit_search: term || null, credit_page: null })
  }

  const handleCreditPageChange = (pageUrl: string | null) => {
    if (!pageUrl) return
    const url = new URL(pageUrl, window.location.origin)
    const pageNum = url.searchParams.get("page")
    updateSearchParams({ credit_page: pageNum })
  }

  const handleCreditFilterChange = (filter: string | null) => {
    updateSearchParams({
      credit_filter: filter === "all" ? null : filter,
      credit_page: null,
    })
  }

  const handleRecordInvoice = (delivery: Delivery) => {
    setCreditDelivery(delivery)
    setOpenInvoiceDialog(true)
  }

  const handleViewInvoice = (invoice: Invoice) => {
    setViewInvoiceId(invoice.id)
  }

  const handleUnbatchedSearch = (term: string) => {
    updateSearchParams({ unbatched_search: term || null, unbatched_page: null })
  }

  const handleUnbatchedPageChange = (pageUrl: string | null) => {
    if (!pageUrl) return
    const url = new URL(pageUrl, window.location.origin)
    const pageNum = url.searchParams.get("page")
    updateSearchParams({ unbatched_page: pageNum })
  }

  const openModal = (po: PurchaseOrder) => {
    setSelectedPO(po)
    setOpenPaymentDialog(true)
  }

  const handleMarkBatchClosed = async () => {
    if (!confirmBatch) return
    setIsClosingBatch(true)
    try {
      const response = await markPaymentBatchClosed(confirmBatch.id)
      toast.success(response?.message ?? "Payment batch marked as closed.")
      setConfirmBatch(null)
      refresh()
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(
        axiosError.response?.data?.message ??
          "Failed to mark the payment batch as closed."
      )
    } finally {
      setIsClosingBatch(false)
    }
  }

  const payments = data?.payments
  const batches = data?.batches
  const unbatched = data?.unbatched
  const creditDeliveries = data?.creditDeliveries
  const suppliers = data?.suppliers ?? []

  const stats = payments?.stats
  const total = stats?.total ?? 0
  const pending = stats?.pending ?? 0
  const ongoing = stats?.ongoing ?? 0
  const paid = stats?.paid ?? 0
  const totalRemaining = stats?.total_remaining ?? 0

  const batchStats = batches?.stats
  const batchTotal = batchStats?.total ?? 0
  const batchOpen = batchStats?.open ?? 0
  const batchPaid = batchStats?.paid ?? 0
  const batchRemaining = batchStats?.total_remaining ?? 0
  const batchUnbatched = batchStats?.unbatched_invoices ?? 0

  // Batches still awaiting settlement — drives the notification badge.
  const unpaidBatches = Math.max(0, batchTotal - batchPaid)

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* Hero Header */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="gap-1.5 rounded-full text-xs font-medium">
                <CreditCard className="h-3.5 w-3.5 text-blue-500" />
                <span>Purchasing Finance</span>
              </Badge>
            </div>
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Record & Track Payments
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <CreditCard className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Purchase Payments
              </h1>
            </div>
            <p className="max-w-xl text-sm text-muted-foreground">
              Settle pay-on-purchase orders instantly or group credit purchases into
              supplier payment batches with a shared cutoff period.
            </p>
          </div>
        </div>

        {/* Stat strip */}
        {activeTab === "credit" ? (
          <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3 lg:grid-cols-5">
            <Stat label="Total Batches" value={String(batchTotal)} icon={CalendarRange} valueClassName="text-foreground" />
            <Stat label="Open" value={String(batchOpen)} icon={Clock} valueClassName="text-amber-600 dark:text-amber-500" dot="bg-amber-500" />
            <Stat label="Paid" value={String(batchPaid)} icon={CheckCircle2} valueClassName="text-emerald-600 dark:text-emerald-500" dot="bg-emerald-500" />
            <Stat
              label="Outstanding"
              value={`₱${Number(batchRemaining).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              icon={Wallet}
              valueClassName="text-blue-600 dark:text-blue-500"
              dot="bg-blue-500"
            />
            <Stat
              label="Unbatched Invoices"
              value={String(batchUnbatched)}
              icon={Boxes}
              valueClassName="text-violet-600 dark:text-violet-500"
              dot="bg-violet-500"
            />
          </div>
        ) : (
          <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-5">
            <Stat label="Total Orders" value={String(total)} icon={ShoppingCart} valueClassName="text-foreground" />
            <Stat label="Pending" value={String(pending)} icon={Clock} valueClassName="text-amber-600 dark:text-amber-500" dot="bg-amber-500" />
            <Stat label="Ongoing" value={String(ongoing)} icon={CircleDollarSign} valueClassName="text-blue-600 dark:text-blue-500" dot="bg-blue-500" />
            <Stat label="Fully Settled" value={String(paid)} icon={CheckCircle2} valueClassName="text-emerald-600 dark:text-emerald-500" dot="bg-emerald-500" />
            <Stat
              label="Total Remaining"
              value={`₱${Number(totalRemaining).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              icon={PhilippinePeso}
              valueClassName="text-violet-600 dark:text-violet-500"
              dot="bg-violet-500"
            />
          </div>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="mb-6">
          <TabsTrigger value="on_purchase" className="gap-1.5">
            <ShoppingCart className="h-4 w-4" />
            Pay on Purchase
          </TabsTrigger>
          {canSeeCredit && (
            <TabsTrigger value="credit" className="gap-1.5">
              <CalendarRange className="h-4 w-4" />
              Credit
              {isAdmin && unpaidBatches > 0 && (
                <Badge
                  className="ml-1 h-5 min-w-5 justify-center rounded-full border-transparent bg-destructive px-1.5 text-[10px] font-semibold text-white tabular-nums"
                  aria-label={`${unpaidBatches} unpaid batches`}
                >
                  {unpaidBatches}
                </Badge>
              )}
            </TabsTrigger>
          )}
        </TabsList>

        {/* ── Pay on Purchase tab ── */}
        <TabsContent value="on_purchase" className="space-y-6">
          <div className="flex flex-wrap items-center gap-3 sm:justify-end">
            <Select value={activeYear} onValueChange={handleYearChange}>
              <SelectTrigger className="w-[120px]">
                <SelectValue placeholder="Year" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Years</SelectItem>
                <SelectItem value="2026">2026</SelectItem>
                <SelectItem value="2025">2025</SelectItem>
                <SelectItem value="2024">2024</SelectItem>
              </SelectContent>
            </Select>

            <Select value={activeMonth} onValueChange={handleMonthChange}>
              <SelectTrigger className="w-[130px] capitalize">
                <SelectValue placeholder="Month" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Months</SelectItem>
                <SelectItem value="january">January</SelectItem>
                <SelectItem value="february">February</SelectItem>
                <SelectItem value="march">March</SelectItem>
                <SelectItem value="april">April</SelectItem>
                <SelectItem value="may">May</SelectItem>
                <SelectItem value="june">June</SelectItem>
                <SelectItem value="july">July</SelectItem>
                <SelectItem value="august">August</SelectItem>
                <SelectItem value="september">September</SelectItem>
                <SelectItem value="october">October</SelectItem>
                <SelectItem value="november">November</SelectItem>
                <SelectItem value="december">December</SelectItem>
              </SelectContent>
            </Select>

            <Select value={activeStatus} onValueChange={handleStatusChange}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="ongoing">Ongoing</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {payments ? (
            <PurchasePaymentTable
              data={payments}
              onOpenModal={openModal}
              onPageChange={handlePageChange}
              onSearch={handleSearch}
              initialSearch={searchParam}
            />
          ) : (
            <EmptyPayments />
          )}
        </TabsContent>

        {/* ── Credit tab ── */}
        <TabsContent value="credit" className="space-y-6">
          <div
            className={cn(
              "flex flex-wrap items-center gap-3",
              isAdmin ? "justify-end" : "justify-between"
            )}
          >
            {/* Administrators go straight to the batches table, so the
                deliveries / batches / unbatched switcher is custodian-only. */}
            {!isAdmin && (
              <Tabs value={activeCreditView} onValueChange={handleCreditViewChange}>
                <TabsList>
                  <TabsTrigger value="deliveries" className="gap-1.5">
                    <Truck className="h-4 w-4" />
                    Deliveries
                  </TabsTrigger>
                  <TabsTrigger value="batches" className="gap-1.5">
                    <Layers className="h-4 w-4" />
                    Batches
                  </TabsTrigger>
                  <TabsTrigger value="unbatched" className="gap-1.5">
                    <Boxes className="h-4 w-4" />
                    Unbatched
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            )}

            {activeCreditView === "batches" ? (
              <div className="flex items-center gap-3">
                <Select value={activeBatchStatus} onValueChange={handleBatchStatusChange}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                  </SelectContent>
                </Select>

                {/* Creating a batch is the custodian's job; admins only review. */}
                {!isAdmin && (
                  <Button
                    onClick={() => setOpenBatchDialog(true)}
                    className="cursor-pointer gap-1.5 bg-blue-600 text-white hover:bg-blue-700"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    Create Batch Period
                  </Button>
                )}
              </div>
            ) : activeCreditView === "unbatched" ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CircleDollarSign className="h-4 w-4" />
                <span>Credit invoices not yet grouped into a batch.</span>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Select
                  value={activeCreditFilter}
                  onValueChange={handleCreditFilterChange}
                >
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="Filter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Deliveries</SelectItem>
                    <SelectItem value="invoiced">Invoiced</SelectItem>
                    <SelectItem value="uninvoiced">Not Invoiced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {activeCreditView === "deliveries" ? (
            <CreditDeliveriesTable
              data={creditDeliveries ?? null}
              onPageChange={handleCreditPageChange}
              onSearch={handleCreditSearch}
              initialSearch={creditSearchParam}
              onRecordInvoice={handleRecordInvoice}
              onViewInvoice={handleViewInvoice}
            />
          ) : activeCreditView === "batches" ? (
            <PaymentBatchTable
              data={batches ?? null}
              onPageChange={handleBatchPageChange}
              onSearch={handleBatchSearch}
              initialSearch={batchSearchParam}
              onMarkClosed={(batch) => setConfirmBatch(batch)}
              onRecordPayment={(batch) => {
                setSelectedBatch(batch)
                setOpenBatchPayment(true)
              }}
            />
          ) : (
            <UnbatchedCreditTable
              data={unbatched ?? null}
              onPageChange={handleUnbatchedPageChange}
              onSearch={handleUnbatchedSearch}
              initialSearch={unbatchedSearchParam}
              onViewInvoice={handleViewInvoice}
            />
          )}
        </TabsContent>
      </Tabs>

      {/* Record Payment Dialog (pay-on-purchase — itemised) */}
      {openPaymentDialog && selectedPO && (
        <RecordPurchaseOrderPaymentDialog
          key={selectedPO.id}
          open={openPaymentDialog}
          setOpen={setOpenPaymentDialog}
          purchaseOrderId={selectedPO.id}
          onSuccess={refresh}
        />
      )}

      {/* Create Payment Batch Dialog Component */}
      <CreatePaymentBatchDialog
        open={openBatchDialog}
        onOpenChange={setOpenBatchDialog}
        suppliers={suppliers}
        onSuccess={refresh}
      />

      {/* Record Payment against a batch */}
      {openBatchPayment && selectedBatch && (
        <RecordPaymentDialog
          open={openBatchPayment}
          onOpenChange={setOpenBatchPayment}
          paymentBatch={selectedBatch}
          onSuccess={refresh}
        />
      )}

      {/* Mark batch as closed confirmation */}
      <AlertDialog
        open={!!confirmBatch}
        onOpenChange={(open) => {
          if (!open) setConfirmBatch(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark batch as closed?</AlertDialogTitle>
            <AlertDialogDescription>
              Closing <strong>{confirmBatch?.code}</strong> locks the period and
              its invoices. You'll then be able to record payments against this
              batch.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleMarkBatchClosed}
              disabled={isClosingBatch}
              className="cursor-pointer bg-blue-600 text-white hover:bg-blue-700"
            >
              {isClosingBatch ? (
                <>
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  Closing...
                </>
              ) : (
                "Mark as Closed"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Record Invoice for a credit delivery */}
      {openInvoiceDialog && creditDelivery && (
        <RecordInvoiceDialog
          key={creditDelivery.id}
          open={openInvoiceDialog}
          setOpen={setOpenInvoiceDialog}
          deliveryId={creditDelivery.id}
          onSuccess={() => {
            setOpenInvoiceDialog(false)
            refresh()
          }}
        />
      )}

      {/* Invoice view */}
      <InvoiceViewDialog
        key={viewInvoiceId ?? "none"}
        open={viewInvoiceId !== null}
        onOpenChange={(open) => {
          if (!open) setViewInvoiceId(null)
        }}
        invoiceId={viewInvoiceId}
        onSuccess={refresh}
      />
    </div>
  )
}

function EmptyPayments() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border bg-card py-16 text-center">
      <div className="rounded-full bg-muted p-3">
        <CreditCard className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
      </div>
      <div>
        <p className="text-sm font-medium text-foreground">No Purchase Payments Found</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          There are no pay-on-purchase orders to display.
        </p>
      </div>
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
  valueClassName,
  dot,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  valueClassName?: string
  dot?: string
}) {
  return (
    <div className="bg-background p-4">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <div className="flex items-baseline gap-2">
        {dot && (
          <span
            className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dot)}
            aria-hidden
          />
        )}
        <p
          className={cn(
            "truncate font-mono text-lg font-semibold tabular-nums",
            valueClassName
          )}
        >
          {value}
        </p>
      </div>
    </div>
  )
}

export default PurchasePaymentsIndex
