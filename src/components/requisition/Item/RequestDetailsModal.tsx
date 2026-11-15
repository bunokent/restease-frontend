import { useState, useEffect, useCallback } from "react"
import type { ReactNode } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { CalendarDays, ClipboardList, Loader2 } from "lucide-react"

import type { Request, RequestItem } from "@/types/requisition.type"
import { cancelRequest, fetchUserRequest } from "@/services/requisition.service"
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"

import RequestItemsCard from "./RequestItemsCard"
import RequestItemEditModal from "./RequestItemEditModal"
import DispatchStatus from "../DispatchStatus"

interface Props {
  requestId: string | ""
  open: boolean
  onOpenChange: (open: boolean) => void
  onCancelled: () => Promise<void>
}

const statusVariant = {
  pending: "bg-yellow-100 text-yellow-700",
  approved: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
}

export default function RequestDetailsModal({
  requestId,
  open,
  onOpenChange,
  onCancelled,
}: Props) {
  const [request, setRequest] = useState<Request | null>(null)
  const [loading, setLoading] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  // null = closed, "new" = add mode, RequestItem = edit mode
  const [editingItem, setEditingItem] = useState<RequestItem | "new" | null>(
    null
  )

  // Desktop gets a centered dialog; phones keep the bottom sheet.
  const isDesktop = useMediaQuery("(min-width: 1024px)")

  const renderShell = (children: ReactNode) =>
    isDesktop ? (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[85dvh] w-full max-w-3xl flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-3xl">
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-5 pb-6">
            {children}
          </div>
        </DialogContent>
      </Dialog>
    ) : (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="mx-3 mt-8 max-h-[90dvh] overflow-y-auto rounded-2xl px-4 pt-2 pb-4"
        >
          {children}
        </SheetContent>
      </Sheet>
    )

  // ---- Fetch request when sheet opens ----
  useEffect(() => {
    if (!requestId || !open) {
      setRequest(null)
      return
    }

    let cancelled = false

    async function loadRequest() {
      setLoading(true)
      try {
        const response = await fetchUserRequest(requestId as string)
        if (!cancelled) setRequest(response.data)
      } catch (error) {
        if (cancelled) return
        const axiosError = error as AxiosError<{ message?: string }>
        toast.error(
          axiosError.response?.data?.message ??
            "Failed to load request details."
        )
        onOpenChange(false)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadRequest()
    return () => {
      cancelled = true
    }
  }, [requestId, open, onOpenChange])

  const refreshRequest = useCallback(async () => {
    if (!requestId) return
    try {
      const response = await fetchUserRequest(requestId)
      setRequest(response.data)
    } catch (error) {
      console.error("Failed to refresh request", error)
      toast.error("Failed to refresh request")
    }
  }, [requestId])

  if (!requestId || !open) return null

  if (loading) {
    return renderShell(
      <div className="flex h-40 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!request) return null

  const items = request.request_items ?? []
  const canModify = request.status === "pending"

  async function handleCancelRequest() {
    if (!request) return
    try {
      setCancelling(true)
      const response = await cancelRequest(request.id)
      toast.success(response.message)
      await onCancelled()
      onOpenChange(false)
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(
        axiosError.response?.data?.message ?? "Failed to cancel request."
      )
    } finally {
      setCancelling(false)
    }
  }

  async function handleItemSaved() {
    setEditingItem(null)
    await refreshRequest()
  }

  async function handleItemRemoved() {
    await refreshRequest()
  }

  return (
    <>
      {renderShell(
        <>
          {/* Compact header: title + status on one row */}
          <SheetHeader className="p-0 pr-10">
            <div className="flex min-w-0 items-center gap-2">
              <SheetTitle className="truncate text-base">
                {request.request_number}
              </SheetTitle>
              <Badge
                className={`h-5 shrink-0 py-0 text-[10px] ${
                  statusVariant[request.status as keyof typeof statusVariant] ??
                  ""
                }`}
              >
                <span className="capitalize">{request.status}</span>
              </Badge>
            </div>

            <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" />
              <span>
                {request.created_at
                  ? new Date(request.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "-"}
              </span>
            </div>
          </SheetHeader>

          <div className="space-y-3 pt-2">
            <Separator />

            {/* Dispatch / delivery status */}
            <DispatchStatus transports={request.transports} variant="full" />

            {/* Items */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold">
                  Requested Items
                  <span className="ml-1 font-normal text-muted-foreground">
                    ({items.length})
                  </span>
                </h3>
              </div>

              <RequestItemsCard
                items={items}
                canModify={canModify}
                onEditItem={(item) => setEditingItem(item)}
                onAddItem={() => setEditingItem("new")}
                onItemRemoved={handleItemRemoved}
                requestId={request.id}
              />
            </div>

            {/* Cancel Request */}
            {canModify && (
              <>
                <Separator />
                <Button
                  variant="destructive"
                  size="sm"
                  className="w-full"
                  onClick={handleCancelRequest}
                  disabled={cancelling}
                >
                  {cancelling && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {cancelling ? "Cancelling..." : "Cancel Request"}
                </Button>
              </>
            )}
          </div>
        </>
      )}

      {/* Nested single-item edit/add sheet */}
      {editingItem !== null && (
        <RequestItemEditModal
          requestId={request.id}
          item={editingItem === "new" ? null : editingItem}
          open={editingItem !== null}
          onOpenChange={(next) => {
            if (!next) setEditingItem(null)
          }}
          onSaved={handleItemSaved}
        />
      )}
    </>
  )
}
