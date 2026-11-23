import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, XCircle, Clock, User } from "lucide-react"
import type { CasketRequest } from "@/types/manufacturing.type"

interface Props {
  jobOrder: CasketRequest
}

const formatPrice = (price: string | number | null | undefined) => {
  if (price === null || price === undefined || price === "") return "—"
  const num = Number(price)
  if (isNaN(num)) return "—"
  return `₱${num.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const formatDate = (dateStr: string | null | undefined) => {
  if (!dateStr) return "—"
  return new Date(dateStr).toLocaleString("en-US", {
    month: "2-digit", day: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  })
}

// ✅ Helper to generate the correct URL for uploaded images
const getImageUrl = (path: string | null | undefined) => {
  if (!path) return null
  const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:8000"
  return `${backendUrl}/storage/${path}`
}

const WorkerStatus = ({ acceptedAt, completedAt, actionLabel, currentStatus, completedStatuses }: any) => {
  const isCompleted = !!completedAt || completedStatuses.includes(currentStatus || "")
  const isAccepted = !!acceptedAt || isCompleted

  return (
    <div className="flex flex-wrap items-center gap-2 mt-1">
      {isAccepted ? (
        <Badge className="bg-blue-500 hover:bg-blue-600 gap-1">
          <CheckCircle2 className="h-3 w-3" /> Accepted
        </Badge>
      ) : (
        <Badge variant="outline" className="text-yellow-600 border-yellow-600 gap-1">
          <Clock className="h-3 w-3" /> Pending Acceptance
        </Badge>
      )}

      {isCompleted ? (
        <Badge className="bg-indigo-500 hover:bg-indigo-600 gap-1">
          <CheckCircle2 className="h-3 w-3" /> {actionLabel}
        </Badge>
      ) : (
        <Badge variant="outline" className="text-muted-foreground gap-1">
          <XCircle className="h-3 w-3" /> Not {actionLabel}
        </Badge>
      )}
    </div>
  )
}

export default function JobOrderDetails({ jobOrder }: Props) {
  const mc = jobOrder.manufactured_casket
  const casket = jobOrder.casket

  return (
    <div className="space-y-4">
      {/* General Specs */}
      <div className="flex items-center justify-between border-b pb-3">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold">{casket?.type}</p>
          {jobOrder.is_urgent && (
            <Badge variant="destructive" className="text-xs">URGENT</Badge>
          )}
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{casket?.color}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold">{casket?.size}</p>
        </div>
      </div>

      {/* Client Request */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h4 className="text-sm font-semibold">Client Request</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Custom Size</p>
              <p className="font-medium">{jobOrder.custom_size || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Custom Color</p>
              <p className="font-medium">{jobOrder.custom_color || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Custom Price</p>
              <p className="font-medium">{formatPrice(jobOrder.custom_price)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Production Timeline */}
      <Card>
        <CardContent className="p-4 space-y-6">
          <h4 className="text-sm font-semibold">Production Timeline</h4>

          {/* Carpenter */}
          <div className="space-y-1">
            <p className="text-sm font-semibold">Carpenter</p>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <User className="h-3 w-3" /> 
              {mc?.carpenter ? `${mc.carpenter.f_name} ${mc.carpenter.l_name}` : "Unassigned"}
            </p>
            <WorkerStatus 
              acceptedAt={mc?.carpenter_accepted_at} 
              completedAt={mc?.carpented} 
              actionLabel="Carpented" 
              currentStatus={mc?.status}
              completedStatuses={["carpented", "painter_accepted", "painted", "designer_accepted", "done"]}
            />
            <p className="text-[11px] text-muted-foreground pt-1">
              Accepted: {formatDate(mc?.carpenter_accepted_at)} | Done: {formatDate(mc?.carpented)}
            </p>
            {/* ✅ Carpenter Image */}
            {mc?.carpenter_image_path && (
              <div className="mt-3 border-t pt-3">
                <p className="text-xs font-medium mb-2 text-muted-foreground">Proof of Work:</p>
                <img 
                  src={getImageUrl(mc.carpenter_image_path)!} 
                  alt="Carpenter Proof" 
                  className="h-32 w-auto rounded-md border object-cover cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => window.open(getImageUrl(mc.carpenter_image_path)!, '_blank')}
                />
              </div>
            )}
          </div>

          {/* Painter */}
          <div className="space-y-1">
            <p className="text-sm font-semibold">Painter</p>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <User className="h-3 w-3" /> 
              {mc?.painter ? `${mc.painter.f_name} ${mc.painter.l_name}` : "Unassigned"}
            </p>
            <WorkerStatus 
              acceptedAt={mc?.painter_accepted_at} 
              completedAt={mc?.painted} 
              actionLabel="Painted" 
              currentStatus={mc?.status}
              completedStatuses={["painted", "designer_accepted", "done"]}
            />
            <p className="text-[11px] text-muted-foreground pt-1">
              Accepted: {formatDate(mc?.painter_accepted_at)} | Done: {formatDate(mc?.painted)}
            </p>
            {/* ✅ Painter Image */}
            {mc?.painter_image_path && (
              <div className="mt-3 border-t pt-3">
                <p className="text-xs font-medium mb-2 text-muted-foreground">Proof of Work:</p>
                <img 
                  src={getImageUrl(mc.painter_image_path)!} 
                  alt="Painter Proof" 
                  className="h-32 w-auto rounded-md border object-cover cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => window.open(getImageUrl(mc.painter_image_path)!, '_blank')}
                />
              </div>
            )}
          </div>

          {/* Designer */}
          <div className="space-y-1">
            <p className="text-sm font-semibold">Designer</p>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <User className="h-3 w-3" /> 
              {mc?.designer ? `${mc.designer.f_name} ${mc.designer.l_name}` : "Unassigned"}
            </p>
            <WorkerStatus 
              acceptedAt={mc?.designer_accepted_at} 
              completedAt={mc?.designed} 
              actionLabel="Designed" 
              currentStatus={mc?.status}
              completedStatuses={["done"]}
            />
            <p className="text-[11px] text-muted-foreground pt-1">
              Accepted: {formatDate(mc?.designer_accepted_at)} | Done: {formatDate(mc?.designed)}
            </p>
            {/* ✅ Designer Image */}
            {mc?.designer_image_path && (
              <div className="mt-3 border-t pt-3">
                <p className="text-xs font-medium mb-2 text-muted-foreground">Proof of Work:</p>
                <img 
                  src={getImageUrl(mc.designer_image_path)!} 
                  alt="Designer Proof" 
                  className="h-32 w-auto rounded-md border object-cover cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => window.open(getImageUrl(mc.designer_image_path)!, '_blank')}
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}