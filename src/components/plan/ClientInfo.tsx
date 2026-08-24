// components/plan/ViewClientModal/ClientInfo.tsx
import { User, Phone, Calendar, MapPin } from "lucide-react"
import type { Client } from "@/types/plan.type"

interface ClientInfoProps {
  client: Client
}

export const ClientInfo = ({ client }: ClientInfoProps) => {

  const formatDateForDisplay = (dateString: string | null | undefined): string => {
    if (!dateString) return "N/A"
    try {
        const date = new Date(dateString)
        if (isNaN(date.getTime())) return dateString
        return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
        })
    } catch {
        return dateString
    }
}

  return (
    <>
      {/* Personal Information */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <User className="h-4 w-4" />
          Personal Information
        </h4>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-lg border p-3">
            <User className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground uppercase">Sex</p>
              <p className="text-sm font-medium capitalize truncate">{client.sex || "N/A"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border p-3">
            <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground uppercase">Date of Birth</p>
              <p className="text-sm font-medium truncate">{formatDateForDisplay(client.dob)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border p-3 sm:col-span-2">
            <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground uppercase">Address</p>
              <p className="text-sm font-medium break-words">{client.address || "N/A"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border p-3">
            <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground uppercase">Contact Number</p>
              <p className="text-sm font-medium truncate">{client.contact_number || "N/A"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border p-3">
            <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground uppercase">Civil Status</p>
              <p className="text-sm font-medium capitalize truncate">{client.civil_status || "N/A"}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}