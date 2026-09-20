import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Lock } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import type { PurchaseOrder } from "@/types/purchasing.type"
import { approvePO, declinePO } from "@/services/purchasing.service"
import { PurchaseOrderUpdateForm } from "./PurchaseOrderUpdateForm"

interface EditPurchaseOrderProps {
  purchaseOrder: PurchaseOrder
  className?: string
}

export function PurchaseOrderReviewForm({
  purchaseOrder,
  className,
}: EditPurchaseOrderProps) {
  const params = useParams()
  const navigate = useNavigate()

  const [isDirty, setIsDirty] = useState(false)
  const [approvedData, setApprovedData] = useState<{ remarks: string | null }>({
    remarks: null,
  })
  const [declinedData, setDeclinedData] = useState<{ reason: string }>({
    reason: "",
  })
  const [openApproved, setOpenApproved] = useState(false)
  const [openDeclined, setOpenDeclined] = useState(false)

  async function handleApprove() {
    try {
      const response = await approvePO(params.id ?? "", approvedData)
      toast.success(response.message)
      setOpenApproved(false)
      navigate("..", { replace: true, relative: "path" })
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response && axiosError.response.status >= 400) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        toast.error(axiosError.response.data.message)
      }
    }
  }

  async function handleDecline() {
    if (!declinedData.reason || declinedData.reason.trim() === "") {
      toast.error("Please provide a reason for declining.")
      return
    }

    try {
      const response = await declinePO(params.id ?? "", declinedData)
      toast.success(response.message)
      setOpenDeclined(false)
      navigate("..", { replace: true, relative: "path" })
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response && axiosError.response.status >= 400) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        toast.error(axiosError.response.data.message)
      }
    }
  }

  // ── Status guard ──
  if (purchaseOrder.status !== "pending") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
        <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
          <Lock
            className="h-12 w-12 text-blue-500 dark:text-blue-400"
            strokeWidth={1.5}
          />
        </div>
        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
          Purchase Order Cannot Be Reviewed
        </h3>
        <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
          Only pending purchase orders can be reviewed. This order is currently{" "}
          <span className="font-medium capitalize">{purchaseOrder.status}</span>
          .
        </p>
        <Link to={".."} relative="path">
          <Button variant="outline" className="cursor-pointer">
            View Purchase Order
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className={className}>
      {/* ─── Approve / Decline action bar ─── */}
      <div className="mb-4 flex justify-end gap-2">
        <Button
          variant="outline"
          className="cursor-pointer"
          onClick={() => setOpenApproved(true)}
          disabled={isDirty}
        >
          Approve
        </Button>
        <Button
          variant="destructive"
          className="cursor-pointer"
          onClick={() => setOpenDeclined(true)}
          disabled={isDirty}
        >
          Decline
        </Button>
      </div>

      {/* ─── Approve Dialog ─── */}
      <Dialog open={openApproved} onOpenChange={setOpenApproved}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Purchase Order</DialogTitle>
            <DialogDescription>
              Confirm approval of this purchase order. You may add optional
              remarks.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="approve-remarks">Remarks (Optional)</Label>
              <Textarea
                id="approve-remarks"
                placeholder="Add any remarks about this approval..."
                value={approvedData.remarks || ""}
                onChange={(e) =>
                  setApprovedData({ remarks: e.target.value || null })
                }
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenApproved(false)}>
              Cancel
            </Button>
            <Button onClick={handleApprove}>Approve</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Decline Dialog ─── */}
      <Dialog open={openDeclined} onOpenChange={setOpenDeclined}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Decline Purchase Order</DialogTitle>
            <DialogDescription>
              Confirm decline of this purchase order. Please provide a reason.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="decline-reason">
                Reason for Decline <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="decline-reason"
                placeholder="Please provide a reason for declining this purchase order..."
                value={declinedData.reason}
                onChange={(e) => setDeclinedData({ reason: e.target.value })}
                rows={3}
              />
              {!declinedData.reason && (
                <p className="text-sm text-destructive">Reason is required</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDeclined(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDecline}
              disabled={
                !declinedData.reason || declinedData.reason.trim() === ""
              }
            >
              Decline
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── The actual editable form (Update) ─── */}
      <PurchaseOrderUpdateForm
        purchaseOrder={purchaseOrder}
        onDirtyChange={setIsDirty}
      />
    </div>
  )
}

export default PurchaseOrderReviewForm
