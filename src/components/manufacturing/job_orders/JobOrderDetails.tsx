import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { CasketRequest } from "@/types/manufacturing.type"

interface JobOrderDetailsProps {
  jobOrder: CasketRequest
}

const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleString() : "—"

const JobOrderDetails = ({ jobOrder }: JobOrderDetailsProps) => {
  const mc = jobOrder.manufactured_casket

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            Job Order {mc?.serial_num ?? ""}
          </h1>
          <p className="text-sm text-muted-foreground">
            Deadline: {formatDate(jobOrder.deadline)}
          </p>
        </div>
        <Badge>{mc?.status ?? "—"}</Badge>
      </div>

      {/* Casket Details */}
      <Card>
        <CardHeader>
          <CardTitle>Casket Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Type</p>
            <p className="font-medium">{jobOrder.casket?.type ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Color</p>
            <p className="font-medium">{jobOrder.casket?.color ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Size</p>
            <p className="font-medium">{jobOrder.casket?.size ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Price</p>
            <p className="font-medium">
              ₱{Number(jobOrder.casket?.price ?? 0).toFixed(2)}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Client Request */}
      <Card>
        <CardHeader>
          <CardTitle>Client Request</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Custom Size</p>
            <p className="font-medium">{jobOrder.custom_size ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Custom Color</p>
            <p className="font-medium">{jobOrder.custom_color ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Custom Price</p>
            <p className="font-medium">
              {jobOrder.custom_price
                ? `₱${Number(jobOrder.custom_price).toFixed(2)}`
                : "—"}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* ✅ Production Timeline with Acceptance Badges */}
      <Card>
        <CardHeader>
          <CardTitle>Production Timeline</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 text-sm">
          {/* Carpenter */}
          <div className="space-y-2">
            <p className="font-semibold text-foreground">Carpenter</p>
            <p className="text-muted-foreground">
              {mc?.carpenter
                ? `${mc.carpenter.f_name} ${mc.carpenter.l_name}`
                : "Unassigned"}
            </p>
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant={mc?.carpenter_accepted_at ? "default" : "outline"}>
                {mc?.carpenter_accepted_at ? "✅ Accepted" : "⏳ Pending Acceptance"}
              </Badge>
              <Badge variant={mc?.carpented ? "default" : "outline"}>
                {mc?.carpented ? "✅ Carpented" : "⏳ Not Carpented"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Accepted: {formatDate(mc?.carpenter_accepted_at)} | Done:{" "}
              {formatDate(mc?.carpented)}
            </p>
          </div>

          {/* Painter */}
          <div className="space-y-2">
            <p className="font-semibold text-foreground">Painter</p>
            <p className="text-muted-foreground">
              {mc?.painter
                ? `${mc.painter.f_name} ${mc.painter.l_name}`
                : "Unassigned"}
            </p>
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant={mc?.painter_accepted_at ? "default" : "outline"}>
                {mc?.painter_accepted_at ? "✅ Accepted" : "⏳ Pending Acceptance"}
              </Badge>
              <Badge variant={mc?.painted ? "default" : "outline"}>
                {mc?.painted ? "✅ Painted" : "⏳ Not Painted"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Accepted: {formatDate(mc?.painter_accepted_at)} | Done:{" "}
              {formatDate(mc?.painted)}
            </p>
          </div>

          {/* Designer */}
          <div className="space-y-2">
            <p className="font-semibold text-foreground">Designer</p>
            <p className="text-muted-foreground">
              {mc?.designer
                ? `${mc.designer.f_name} ${mc.designer.l_name}`
                : "Unassigned"}
            </p>
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant={mc?.designer_accepted_at ? "default" : "outline"}>
                {mc?.designer_accepted_at ? "✅ Accepted" : "⏳ Pending Acceptance"}
              </Badge>
              <Badge variant={mc?.designed ? "default" : "outline"}>
                {mc?.designed ? "✅ Designed" : "⏳ Not Designed"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Accepted: {formatDate(mc?.designer_accepted_at)} | Done:{" "}
              {formatDate(mc?.designed)}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default JobOrderDetails