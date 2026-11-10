// src/pages/roles/rider/Notifications.tsx
import { Bell, Inbox } from "lucide-react"

export default function RiderNotifications() {
  return (
    <div className="px-4 py-5">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
          <Bell className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-lg font-semibold">Notifications</h1>
          <p className="text-xs text-muted-foreground">Updates and alerts</p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <Inbox className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
        </div>
        <div>
          <p className="text-sm font-medium">No new notifications</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            When you receive updates about your transports, they will appear here.
          </p>
        </div>
      </div>
    </div>
  )
}