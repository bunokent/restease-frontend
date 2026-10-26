import { useState } from "react"
import {
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Download,
  MapPin,
  Package,
  Phone,
  Receipt,
  Truck,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  downloadProofOfDelivery,
  downloadAcknowledgementReceipt,
  fetchMyTrips,
} from "@/services/transport.service"
import type { Transport, TransportStatus } from "@/types/transport.type"

interface Props {
  trip: Transport
  onPickUp?: (trip: Transport) => void | Promise<void>
  onStartTransit?: (trip: Transport) => void | Promise<void>
  onHandOver?: (trip: Transport) => void
  onReportFailure?: (trip: Transport) => void
}

const STATUS_BADGE: Record<
  TransportStatus,
  { label: string; className: string }
> = {
  pending: { label: "Pending", className: "bg-muted text-muted-foreground" },
  assigned: {
    label: "Assigned",
    className:
      "bg-blue-500/10 text-blue-600 dark:text-blue-300 border-blue-500/20",
  },
  picked_up: {
    label: "Picked Up",
    className:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  },
  in_transit: {
    label: "In Transit",
    className:
      "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  },
  delivered: {
    label: "Delivered",
    className:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  completed: {
    label: "Completed",
    className:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  failed: {
    label: "Failed",
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground",
  },
}

const formatScheduled = (value: string | null) => {
  if (!value) return "—"
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function RiderTripCard({
  trip,
  onPickUp,
  onStartTransit,
  onHandOver,
  onReportFailure,
}: Props) {
  const badge = STATUS_BADGE[trip.status] ?? STATUS_BADGE.pending
  const itemsCount = trip.items?.length ?? 0
  const [proofExpanded, setProofExpanded] = useState(false)
  const [receiptExpanded, setReceiptExpanded] = useState(false)

  return (
    <Card className="overflow-hidden">
      <CardContent className="space-y-3 p-4">
        {/* Header row */}
        <div className="flex items-center justify-between">
          <Badge variant="outline" className={badge.className}>
            {badge.label}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {trip.transport_number}
          </span>
        </div>

        {/* Recipient + address */}
        <div>
          <p className="text-sm font-semibold">{trip.recipient_name}</p>
          <div className="mt-1.5 flex items-start gap-1.5 text-xs text-muted-foreground">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="whitespace-pre-line">{trip.delivery_address}</span>
          </div>
          {trip.recipient_phone && (
            <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Phone className="h-3.5 w-3.5" />
              <span>{trip.recipient_phone}</span>
            </div>
          )}
        </div>

        <Separator />

        {/* Meta row */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5" />
            <span>{formatScheduled(trip.scheduled_at)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Package className="h-3.5 w-3.5" />
            <span>
              {itemsCount} item{itemsCount !== 1 ? "s" : ""}
            </span>
          </div>
        </div>

        {/* Items list */}
        {itemsCount > 0 && (
          <ul className="space-y-1 text-xs">
            {trip.items!.map((line) => (
              <li
                key={line.id}
                className="flex items-center justify-between text-muted-foreground"
              >
                <span className="truncate">{line.item_name}</span>
                <span className="tabular-nums">× {line.quantity}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Actions per status */}
        <div className="flex flex-wrap gap-2 pt-1">
          {trip.status === "assigned" && onPickUp && (
            <Button size="sm" className="flex-1" onClick={() => onPickUp(trip)}>
              <Truck className="mr-1.5 h-4 w-4" />
              Confirm Pick Up
            </Button>
          )}

          {trip.status === "picked_up" && onStartTransit && (
            <Button
              size="sm"
              className="flex-1"
              onClick={() => onStartTransit(trip)}
            >
              Start Transit
            </Button>
          )}

          {trip.status === "in_transit" && onHandOver && onReportFailure && (
            <>
              <Button
                size="sm"
                className="flex-1"
                onClick={() => onHandOver(trip)}
              >
                Mark Delivered
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onReportFailure(trip)}
              >
                Report Issue
              </Button>
            </>
          )}

          {trip.status === "delivered" && (
            <p className="text-xs text-muted-foreground">
              Waiting for employee confirmation
            </p>
          )}

          {trip.status === "completed" && (
            <p className="text-xs text-emerald-600 dark:text-emerald-400">
              ✓ Delivered
            </p>
          )}

          {trip.status === "failed" && trip.failure_reason && (
            <p className="text-xs text-destructive">{trip.failure_reason}</p>
          )}
        </div>

        {/* Proof of Delivery Preview (collapsible) */}
        {trip.proof_of_delivery_url && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setProofExpanded((prev) => !prev)}
              className="flex w-full items-center justify-between border-b border-b-transparent px-2 py-1.5 text-xs font-medium text-muted-foreground hover:border-b-muted/30 hover:text-foreground"
            >
              <span className="flex items-center gap-1.5">
                {proofExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
                Proof of Delivery
              </span>
            </Button>
            {proofExpanded && (
              <div className="mt-1 rounded-lg border bg-muted/50 p-3">
                <img
                  src={trip.proof_of_delivery_url}
                  alt="Proof of Delivery"
                  className="mx-auto max-h-52 w-auto rounded-md object-contain"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3 w-full"
                  onClick={() =>
                    downloadProofOfDelivery(trip.id, trip.transport_number)
                  }
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Download Photo
                </Button>
              </div>
            )}
          </>
        )}

        {/* Acknowledgement Receipt (collapsible) */}
        {trip.acknowledgement_receipt_url && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setReceiptExpanded((prev) => !prev)}
              className="flex w-full items-center justify-between border-b border-b-transparent px-2 py-1.5 text-xs font-medium text-muted-foreground hover:border-b-muted/30 hover:text-foreground"
            >
              <span className="flex items-center gap-1.5">
                {receiptExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
                Acknowledgement Receipt
              </span>
            </Button>
            {receiptExpanded && (
              <div className="mt-1 rounded-lg border bg-muted/50 p-3">
                <img
                  src={trip.acknowledgement_receipt_url}
                  alt="Acknowledgement Receipt"
                  className="mx-auto max-h-52 w-auto rounded-md object-contain"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3 w-full"
                  onClick={() =>
                    downloadAcknowledgementReceipt(
                      trip.id,
                      trip.transport_number
                    )
                  }
                >
                  <Receipt className="mr-1.5 h-3.5 w-3.5" />
                  Download Receipt
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
