import { useState } from "react"
import {
  useLoaderData,
  useNavigate,
  useSearchParams,
  useRevalidator,
  type LoaderFunctionArgs,
} from "react-router-dom"
import {
  fetchPurchasePayments,
  recordPurchasePayment,
} from "@/services/purchasing.service.ts"
import type {
  PurchaseOrder,
  PurchaseOrderPagination,
  RecordPurchasePaymentRequest,
} from "@/types/purchasing.type.ts"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { CreditCard, Search, PhilippinePeso, CheckCircle2, Clock, CalendarDays, ShoppingCart } from "lucide-react"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { cn } from "@/lib/utils"

// eslint-disable-next-line react-refresh/only-export-components
export const purchasePaymentsLoader = async ({ url }: LoaderFunctionArgs) => {
  try {
    const newURL = new URL(url)
    const payment_terms = newURL.searchParams.get("payment_terms") ?? "on_purchase"
    const status = newURL.searchParams.get("status") ?? "all"
    const search = newURL.searchParams.get("search") ?? ""
    const page = newURL.searchParams.get("page") ?? "1"

    const response = await fetchPurchasePayments({
      payment_terms,
      status,
      search,
      page,
    })

    return response.data as PurchaseOrderPagination & {
      stats: {
        total: number
        completed: number
        paid: number
        total_remaining: number
      }
    }
  } catch (error) {
    console.error(error)
    return null
  }
}

const PurchasePaymentsIndex = () => {
  const data = useLoaderData<Awaited<ReturnType<typeof purchasePaymentsLoader>>>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { revalidate } = useRevalidator()

  const activeTerms = searchParams.get("payment_terms") ?? "on_purchase"
  const activeStatus = searchParams.get("status") ?? "all"
  const searchParam = searchParams.get("search") ?? ""

  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null)
  const [openPaymentDialog, setOpenPaymentDialog] = useState<boolean>(false)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  // Form state
  const [amountPaid, setAmountPaid] = useState<string>("")
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "cheque">("cash")
  const [bankName, setBankName] = useState<string>("")
  const [checkNumber, setCheckNumber] = useState<string>("")
  const [checkDate, setCheckDate] = useState<string>("")
  const [referenceNumber, setReferenceNumber] = useState<string>("")
  const [paidAt, setPaidAt] = useState<string>(new Date().toISOString().split("T")[0])
  const [notes, setNotes] = useState<string>("")

  const handleTabChange = (terms: string) => {
    const params = new URLSearchParams(searchParams)
    params.set("payment_terms", terms)
    params.delete("page")
    navigate(`?${params.toString()}`)
  }

  const handleStatusChange = (status: string) => {
    const params = new URLSearchParams(searchParams)
    params.set("status", status)
    params.delete("page")
    navigate(`?${params.toString()}`)
  }

  const handleSearch = (term: string) => {
    const params = new URLSearchParams(searchParams)
    if (term) {
      params.set("search", term)
    } else {
      params.delete("search")
    }
    params.delete("page")
    navigate(`?${params.toString()}`, { replace: true })
  }

  const openModal = (po: PurchaseOrder) => {
    setSelectedPO(po)
    setAmountPaid(String(po.remaining_balance ?? po.total))
    setPaymentMethod("cash")
    setBankName("")
    setCheckNumber("")
    setCheckDate("")
    setReferenceNumber("")
    setPaidAt(new Date().toISOString().split("T")[0])
    setNotes("")
    setOpenPaymentDialog(true)
  }

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPO) return

    const numAmount = parseFloat(amountPaid)
    const numRemaining = parseFloat(String(selectedPO.remaining_balance ?? 0))

    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Please enter a valid amount paid.")
      return
    }

    if (numAmount > numRemaining) {
      toast.error("Amount paid cannot exceed remaining balance.")
      return
    }

    if (paymentMethod === "cheque") {
      if (!bankName || !checkNumber || !checkDate) {
        toast.error("Bank name, check number, and check date are required for cheque payments.")
        return
      }
    }

    setIsSubmitting(true)
    try {
      const payload: RecordPurchasePaymentRequest = {
        amount_paid: numAmount,
        payment_method: paymentMethod,
        bank_name: paymentMethod === "cheque" ? bankName : null,
        check_number: paymentMethod === "cheque" ? checkNumber : null,
        check_date: paymentMethod === "cheque" ? checkDate : null,
        reference_number: referenceNumber || null,
        paid_at: paidAt,
        notes: notes || null,
      }

      const response = await recordPurchasePayment(selectedPO.id, payload)
      toast.success(response?.message ?? "Payment recorded successfully.")
      setOpenPaymentDialog(false)
      revalidate()
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string; errors?: Record<string, string[]> }>
      const errMsg = axiosError.response?.data?.message || Object.values(axiosError.response?.data?.errors || {})[0]?.[0] || "Failed to record payment."
      toast.error(errMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const purchaseOrders = data?.data ?? []
  const stats = data?.stats

  const total = stats?.total ?? 0
  const completed = stats?.completed ?? 0
  const paid = stats?.paid ?? 0
  const totalRemaining = stats?.total_remaining ?? 0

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
              Record cash and cheque payments for purchase orders across Pay on Purchase and Credit terms. Monitor remaining balances and settlement statuses.
            </p>
          </div>
        </div>

        {/* Stat strip below */}
        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat label="Total Orders" value={String(total)} icon={ShoppingCart} valueClassName="text-foreground" />
          <Stat label="Completed" value={String(completed)} icon={Clock} valueClassName="text-primary" dot="bg-primary" />
          <Stat label="Fully Settled" value={String(paid)} icon={CheckCircle2} valueClassName="text-emerald-600 dark:text-emerald-500" dot="bg-emerald-500" />
          <Stat
            label="Total Remaining"
            value={`₱${Number(totalRemaining).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            icon={PhilippinePeso}
            valueClassName="text-blue-600 dark:text-blue-500"
            dot="bg-blue-500"
          />
        </div>
      </div>

      {/* Payment Terms Tabs */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={activeTerms} onValueChange={handleTabChange} className="w-full sm:w-auto">
          <TabsList className="grid w-full grid-cols-2 sm:w-[320px]">
            <TabsTrigger value="on_purchase">Pay on Purchase</TabsTrigger>
            <TabsTrigger value="credit">Credit</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-72">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by PO number..."
              defaultValue={searchParam}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={activeStatus} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Purchase Orders Table */}
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>PO Number</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>Terms</TableHead>
              <TableHead>Total Amount</TableHead>
              <TableHead>Remaining Balance</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {purchaseOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  No purchase orders found for this payment term.
                </TableCell>
              </TableRow>
            ) : (
              purchaseOrders.map((po) => {
                const isCompleted = po.status === "completed"
                const isPaid = po.status === "paid"
                const remaining = Number(po.remaining_balance ?? 0)

                return (
                  <TableRow key={po.id}>
                    <TableCell className="font-semibold">{po.po_number}</TableCell>
                    <TableCell>{po.supplier?.name ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {po.payment_terms?.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>₱{Number(po.total).toLocaleString("en-US", { minimumFractionDigits: 2 })}</TableCell>
                    <TableCell className="font-medium">
                      ₱{remaining.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={isPaid ? "default" : isCompleted ? "secondary" : "outline"}
                        className={isPaid ? "bg-emerald-600 text-white" : ""}
                      >
                        {po.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {isCompleted && remaining > 0 ? (
                        <Button
                          size="sm"
                          onClick={() => openModal(po)}
                          className="gap-1.5 bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          <PhilippinePeso className="h-3.5 w-3.5" />
                          Record Payment
                        </Button>
                      ) : isPaid ? (
                        <span className="text-xs font-semibold text-emerald-600 flex items-center justify-end gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Fully Settled
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground flex items-center justify-end gap-1">
                          <Clock className="h-3.5 w-3.5" /> Awaiting Completion
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Record Payment Dialog */}
      <Dialog open={openPaymentDialog} onOpenChange={setOpenPaymentDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Record Payment for {selectedPO?.po_number}</DialogTitle>
            <DialogDescription>
              Supplier: {selectedPO?.supplier?.name} | Remaining Balance: ₱
              {Number(selectedPO?.remaining_balance ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRecordPayment} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount Paid (₱)</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                max={Number(selectedPO?.remaining_balance ?? 0)}
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2 col-span-full">
              <Label htmlFor="payment_method">Payment Method</Label>
              <Select
                value={paymentMethod}
                onValueChange={(val: "cash" | "cheque") => setPaymentMethod(val)}
              >
                <SelectTrigger id="payment_method" className="w-full">
                  <SelectValue placeholder="Select method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {paymentMethod === "cheque" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="bank_name">Bank Name</Label>
                  <Input
                    id="bank_name"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. BDO, BPI"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="check_number">Check Number</Label>
                    <Input
                      id="check_number"
                      value={checkNumber}
                      onChange={(e) => setCheckNumber(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="check_date">Check Date</Label>
                    <Input
                      id="check_date"
                      type="date"
                      value={checkDate}
                      onChange={(e) => setCheckDate(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="reference_number">Reference Number (Optional)</Label>
              <Input
                id="reference_number"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="Receipt / Reference No."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="paid_at">Payment Date</Label>
              <Input
                id="paid_at"
                type="date"
                value={paidAt}
                onChange={(e) => setPaidAt(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes / Remarks</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes regarding this payment..."
                rows={2}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpenPaymentDialog(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700 text-white">
                {isSubmitting ? "Recording..." : "Save Payment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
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
