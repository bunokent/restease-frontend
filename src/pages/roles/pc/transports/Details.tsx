// pages/roles/pc/transports/Details.tsx
import { useEffect, useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import {
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileUp,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Package,
  Phone,
  Truck,
  User,
  XCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  fetchTransportById,
  downloadTransportReceipt,
  uploadAcknowledgementReceipt,
} from "@/services/transport.service"
import type { Transport, TransportStatus } from "@/types/transport.type"
import { cn } from "@/lib/utils"

const STATUS_STYLES: Record<
  TransportStatus,
  { label: string; className: string }
> = {
  pending: { label: "Pending", className: "bg-muted text-muted-foreground" },
  assigned: {
    label: "Assigned",
    className:
      "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20",
  },
  picked_up: {
    label: "Picked Up",
    className:
      "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
  },
  in_transit: {
    label: "In Transit",
    className:
      "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20",
  },
  delivered: {
    label: "Delivered",
    className:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
  },
  completed: {
    label: "Completed",
    className:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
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

const formatDateTime = (value: string | null) => {
  if (!value) return "—"
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default function TransportDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const [transport, setTransport] = useState<Transport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [uploadingReceipt, setUploadingReceipt] = useState(false)
  const receiptCameraInputRef = useRef<HTMLInputElement>(null)
  const receiptFileInputRef = useRef<HTMLInputElement>(null)
  const [receiptPreviewOpen, setReceiptPreviewOpen] = useState(false)
  const [proofPreviewOpen, setProofPreviewOpen] = useState(false)
  const [receiptModalOpen, setReceiptModalOpen] = useState(false)
  const [selectedReceiptFile, setSelectedReceiptFile] = useState<File | null>(null)
  const [receiptFilePreview, setReceiptFilePreview] = useState<string | null>(null)

  const loadTransport = async () => {
    if (!id) return
    setLoading(true)
    setError(null)

    try {
      const res = await fetchTransportById(id)
      setTransport(res?.data ?? null)
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to load transport.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTransport()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const handleDownload = async () => {
    if (!transport) return
    setDownloading(true)
    try {
      await downloadTransportReceipt(transport.id, transport.transport_number)
    } catch (err) {
      console.error("Failed to download receipt:", err)
    } finally {
      setDownloading(false)
    }
  }

  const handleReceiptFileSelect = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    setSelectedReceiptFile(file)
    setReceiptFilePreview(URL.createObjectURL(file))
    e.target.value = ""
  }

  const handleConfirmUpload = async () => {
    if (!selectedReceiptFile || !transport) return
    setUploadingReceipt(true)
    try {
      const res = await uploadAcknowledgementReceipt(
        transport.id,
        selectedReceiptFile
      )
      if (res?.data) {
        setTransport(res.data)
        setReceiptModalOpen(false)
        setSelectedReceiptFile(null)
        if (receiptFilePreview) {
          URL.revokeObjectURL(receiptFilePreview)
          setReceiptFilePreview(null)
        }
      } else {
        await loadTransport()
      }
    } catch (err: any) {
      console.error("Failed to upload acknowledgement receipt:", err)
    } finally {
      setUploadingReceipt(false)
    }
  }

  /* ─────────── Loading ─────────── */
  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  /* ─────────── Error ─────────── */
  if (error || !transport) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <XCircle className="h-10 w-10 text-destructive" />
            <p className="text-sm font-medium">Transport not found</p>
            <p className="text-xs text-muted-foreground">
              {error ?? "The transport may have been deleted."}
            </p>
            <Button variant="outline" size="sm" className="mt-2">
              <Link to="/pc/transports">Back to Transports</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const badge = STATUS_STYLES[transport.status] ?? STATUS_STYLES.pending
  const itemsCount = transport.items?.length ?? 0

  /* ─────────── Timeline ─────────── */
  const timeline = [
    { label: "Created", at: transport.created_at, done: true },
    { label: "Assigned", at: transport.created_at, done: !!transport.rider },
    {
      label: "Picked Up",
      at: transport.picked_up_at,
      done: !!transport.picked_up_at,
    },
    {
      label: "In Transit",
      at: transport.picked_up_at,
      done:
        !!transport.picked_up_at &&
        transport.status !== "assigned" &&
        transport.status !== "picked_up",
    },
    {
      label: "Delivered",
      at: transport.delivered_at,
      done: !!transport.delivered_at,
    },
    {
      label: "Completed",
      at: transport.completed_at,
      done: !!transport.completed_at,
    },
  ]

  return (
    <div className="container mx-auto space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <Button variant="ghost" size="icon" className="-ml-2">
            <Link to="/pc/transports">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">
                {transport.transport_number}
              </h1>
              <Badge variant="outline" className={badge.className}>
                {badge.label}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Created {formatDateTime(transport.created_at)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={receiptCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleReceiptFileSelect}
          />
          <input
            ref={receiptFileInputRef}
            type="file"
            accept="image/*,.pdf"
            className="hidden"
            onChange={handleReceiptFileSelect}
          />
          <Button
            variant="outline"
            onClick={() => setReceiptModalOpen(true)}
            disabled={
              uploadingReceipt ||
              !!(
                transport.acknowledgement_receipt_url ||
                transport.acknowledgement_receipt_path
              )
            }
          >
            {uploadingReceipt ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <FileUp className="mr-2 h-4 w-4" />
            )}
            {uploadingReceipt
              ? "Uploading…"
              : transport.acknowledgement_receipt_url ||
                  transport.acknowledgement_receipt_path
                ? "Receipt Uploaded"
                : "Upload Receipt"}
          </Button>
          <Button onClick={handleDownload} disabled={downloading}>
            {downloading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            {downloading ? "Generating…" : "Download Receipt"}
          </Button>
        </div>
      </div>

      {/* Status Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3">
            {timeline.map((step, i) => (
              <li key={i} className="flex items-start gap-3">
                <div
                  className={cn(
                    "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2",
                    step.done
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-muted-foreground/30 bg-background text-muted-foreground/40"
                  )}
                >
                  {step.done ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  )}
                </div>
                <div className="flex flex-1 items-baseline justify-between gap-2">
                  <span
                    className={cn(
                      "text-sm",
                      step.done ? "font-medium" : "text-muted-foreground"
                    )}
                  >
                    {step.label}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {step.done ? formatDateTime(step.at) : "—"}
                  </span>
                </div>
              </li>
            ))}
          </ol>

          {transport.failure_reason && (
            <div className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <strong>Failure reason:</strong> {transport.failure_reason}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Two-column layout */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Recipient */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-primary" />
              Recipient
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="font-semibold">{transport.recipient_name}</p>
            </div>
            {transport.recipient_phone && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-3.5 w-3.5" />
                <span>{transport.recipient_phone}</span>
              </div>
            )}
            <div className="flex items-start gap-2 text-muted-foreground">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-pre-line">
                {transport.delivery_address}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Rider + Dispatcher */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Truck className="h-4 w-4 text-primary" />
              Rider
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="font-semibold">
                {transport.rider?.name ?? "Unassigned"}
              </p>
              {transport.rider?.contact_number && (
                <div className="mt-1 flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-3.5 w-3.5" />
                  <span>{transport.rider.contact_number}</span>
                </div>
              )}
            </div>
            <Separator />
            <div>
              <p className="text-xs text-muted-foreground">Dispatched by</p>
              <p className="font-medium">{transport.dispatcher?.name ?? "—"}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Items */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Package className="h-4 w-4 text-primary" />
            Items ({itemsCount})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {itemsCount === 0 ? (
            <p className="text-sm text-muted-foreground">
              No items on this transport.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs tracking-wider text-muted-foreground uppercase">
                    <th className="pb-2 font-medium">Item</th>
                    <th className="pb-2 font-medium">Description</th>
                    <th className="pb-2 font-medium">Type</th>
                    <th className="pb-2 font-medium">Unit</th>
                    <th className="pb-2 text-right font-medium">Dispatched</th>
                  </tr>
                </thead>
                <tbody>
                  {transport.items!.map((line) => (
                    <tr key={line.id} className="border-b last:border-0">
                      {/* Item name */}
                      <td className="py-3 align-top">
                        {line.item_detail_id ? (
                          <Link
                            to={`/pc/inventory/items/${line.item_detail_id}`}
                            className="group inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
                          >
                            {line.item_name}
                            <ExternalLink className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-60" />
                          </Link>
                        ) : (
                          <span className="font-medium">{line.item_name}</span>
                        )}
                      </td>

                      {/* Description */}
                      <td className="py-3 align-top">
                        {line.item_description ? (
                          <p className="line-clamp-2 max-w-md text-xs text-muted-foreground">
                            {line.item_description}
                          </p>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        )}
                      </td>

                      {/* Type */}
                      <td className="py-3 align-top">
                        {line.item_type ? (
                          <Badge
                            variant="outline"
                            className="text-[10px] font-medium capitalize"
                          >
                            {line.item_type}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        )}
                      </td>

                      {/* Unit */}
                      <td className="py-3 align-top text-muted-foreground">
                        {line.item_unit ?? "—"}
                      </td>

                      {/* Dispatched quantity */}
                      <td className="py-3 text-right align-top tabular-nums">
                        {line.quantity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Notes */}
      {transport.notes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-line text-muted-foreground">
              {transport.notes}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Rider Notes (if any) */}
      {transport.rider_notes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Rider Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-line text-muted-foreground">
              {transport.rider_notes}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Meta */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-muted-foreground">Scheduled:</span>
            <span className="font-medium">
              {formatDateTime(transport.scheduled_at)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-muted-foreground">Last updated:</span>
            <span className="font-medium">
              {formatDateTime(transport.updated_at)}
            </span>
          </div>
          {transport.received_by_name && (
            <div className="flex items-center gap-2 sm:col-span-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-muted-foreground">Received by:</span>
              <span className="font-medium">{transport.received_by_name}</span>
            </div>
          )}
          {(transport.acknowledgement_receipt_url ||
            transport.acknowledgement_receipt_path ||
            transport.proof_of_delivery_url) && (
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
              {(transport.acknowledgement_receipt_url ||
                transport.acknowledgement_receipt_path) && (
                <>
                  <div className="flex items-center gap-2">
                    <FileUp className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      Acknowledgement receipt:
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setReceiptPreviewOpen(true)}
                  >
                    View Receipt
                  </Button>
                </>
              )}
              {transport.proof_of_delivery_url && (
                <>
                  <div className="flex items-center gap-2">
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      Proof of delivery (receiver photo):
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setProofPreviewOpen(true)}
                  >
                    View Photo
                  </Button>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Acknowledgement Receipt Preview Modal */}
      <Dialog open={receiptPreviewOpen} onOpenChange={setReceiptPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Acknowledgement Receipt</DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-auto rounded-md border bg-muted/20">
            {(() => {
              const url =
                transport.acknowledgement_receipt_url ||
                (transport.acknowledgement_receipt_path
                  ? transport.acknowledgement_receipt_path
                  : "")
              const lower = (url || "").toLowerCase()
              if (lower.includes(".pdf")) {
                return (
                  <iframe
                    src={url}
                    title="Acknowledgement Receipt"
                    className="h-[70vh] w-full"
                  />
                )
              }
              return (
                <img
                  src={url}
                  alt="Acknowledgement Receipt"
                  className="mx-auto max-h-[70vh] w-auto object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = "none"
                  }}
                />
              )
            })()}
          </div>
          <DialogFooter>
            {(transport.acknowledgement_receipt_url ||
              transport.acknowledgement_receipt_path) && (
              <Button
                onClick={() => {
                  const url =
                    transport.acknowledgement_receipt_url ||
                    transport.acknowledgement_receipt_path!
                  const link = document.createElement("a")
                  link.href = url
                  link.download = `${transport.transport_number}_acknowledgement_receipt`
                  document.body.appendChild(link)
                  link.click()
                  document.body.removeChild(link)
                }}
              >
                <Download className="mr-2 h-4 w-4" />
                Download Receipt
              </Button>
            )}
            <Button
              variant="ghost"
              onClick={() => setReceiptPreviewOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Proof of Delivery Preview Modal */}
      <Dialog open={proofPreviewOpen} onOpenChange={setProofPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Proof of Delivery (Receiver Photo)</DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-auto rounded-md border bg-muted/20">
            <img
              src={transport.proof_of_delivery_url || ""}
              alt="Receiver Photo"
              className="mx-auto max-h-[70vh] w-auto object-contain"
              onError={(e) => {
                e.currentTarget.style.display = "none"
              }}
            />
          </div>
          <DialogFooter>
            {transport.proof_of_delivery_url && (
              <Button
                onClick={() => {
                  const url = transport.proof_of_delivery_url!
                  const link = document.createElement("a")
                  link.href = url
                  link.download = `${transport.transport_number}_receiver_photo`
                  document.body.appendChild(link)
                  link.click()
                  document.body.removeChild(link)
                }}
              >
                <Download className="mr-2 h-4 w-4" />
                Download Photo
              </Button>
            )}
            <Button variant="ghost" onClick={() => setProofPreviewOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload Acknowledgement Receipt Modal */}
      <Dialog open={receiptModalOpen} onOpenChange={setReceiptModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Acknowledgement Receipt</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedReceiptFile ? (
              <>
                <div className="flex items-center gap-2 text-sm">
                  <FileUp className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">
                    {selectedReceiptFile.name}
                  </span>
                </div>
                <div className="max-h-[40vh] overflow-auto rounded-md border bg-muted/20">
                  {selectedReceiptFile.type === "application/pdf" ? (
                    <iframe
                      src={receiptFilePreview || ""}
                      title="Receipt Preview"
                      className="h-[40vh] w-full"
                    />
                  ) : (
                    <img
                      src={receiptFilePreview || ""}
                      alt="Receipt preview"
                      className="mx-auto max-h-[40vh] w-auto object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = "none"
                      }}
                    />
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedReceiptFile(null)
                    if (receiptFilePreview) {
                      URL.revokeObjectURL(receiptFilePreview)
                      setReceiptFilePreview(null)
                    }
                  }}
                >
                  Remove file
                </Button>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="text-xs text-muted-foreground">
                  Choose how to upload the receipt:
                </p>
                <Button
                  variant="outline"
                  onClick={() => receiptCameraInputRef.current?.click()}
                  disabled={uploadingReceipt}
                >
                  <Camera className="mr-2 h-4 w-4" />
                  Open Camera
                </Button>
                <Button
                  variant="outline"
                  onClick={() => receiptFileInputRef.current?.click()}
                  disabled={uploadingReceipt}
                >
                  <ImageIcon className="mr-2 h-4 w-4" />
                  Choose File
                </Button>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                setReceiptModalOpen(false)
                setSelectedReceiptFile(null)
                if (receiptFilePreview) {
                  URL.revokeObjectURL(receiptFilePreview)
                  setReceiptFilePreview(null)
                }
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmUpload}
              disabled={!selectedReceiptFile || uploadingReceipt}
            >
              {uploadingReceipt ? "Uploading…" : "Confirm Upload"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
