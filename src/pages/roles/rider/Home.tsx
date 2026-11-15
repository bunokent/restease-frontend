import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { fetchMyTrips } from "@/services/transport.service"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Truck,
  CheckCircle2,
  MapPin,
  ArrowRight,
  TrendingUp,
  Bell,
  Info,
  History,
  Package,
  AlertCircle,
} from "lucide-react"
import type { Transport } from "@/types/transport.type"
import { useNotificationsContext } from "@/contexts/NotificationsContext"

// ✅ Circular Progress Component (Cyan for Rider)
const CircularProgress = ({ value }: { value: number }) => {
  const radius = 20
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (value / 100) * circumference

  return (
    <div className="relative flex h-14 w-14 items-center justify-center">
      <svg className="h-14 w-14 -rotate-90 transform">
        <circle
          cx="28"
          cy="28"
          r={radius}
          stroke="currentColor"
          strokeWidth="4"
          fill="transparent"
          className="text-muted/30"
        />
        <circle
          cx="28"
          cy="28"
          r={radius}
          stroke="currentColor"
          strokeWidth="4"
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="text-cyan-500 transition-all duration-1000 ease-out"
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-xs font-bold">{value}%</span>
    </div>
  )
}

const formatTimeAgo = (iso: string) => {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return "Just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export default function RiderHome() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { notifications, markAsRead } = useNotificationsContext()
  const riderId = user?.employee?.id

  const [trips, setTrips] = useState<Transport[]>([])
  const [loading, setLoading] = useState(true)

  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"

  useEffect(() => {
    const loadDashboard = async () => {
      if (!riderId) {
        setLoading(false)
        return
      }

      try {
        const activeRes: any = await fetchMyTrips(riderId, "active")
        const historyRes: any = await fetchMyTrips(riderId, "history")

        const activeTrips: Transport[] =
          activeRes?.data ||
          activeRes?.transports ||
          (Array.isArray(activeRes) ? activeRes : [])
        const historyTrips: Transport[] =
          historyRes?.data ||
          historyRes?.transports ||
          (Array.isArray(historyRes) ? historyRes : [])

        setTrips([...activeTrips, ...historyTrips])
      } catch (err) {
        console.error("Failed to load dashboard", err)
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [riderId])

  // ✅ Compute Stats
  const stats = useMemo(() => {
    const active = trips.filter((t) =>
      ["assigned", "picked_up", "in_transit"].includes(t.status)
    )
    const completed = trips.filter(
      (t) => t.status === "completed" || t.status === "delivered"
    )
    const failed = trips.filter((t) => t.status === "failed")

    return {
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      total: trips.length,
    }
  }, [trips])

  const completionRate = useMemo(() => {
    if (stats.total === 0) return 0
    return Math.round((stats.completed / stats.total) * 100)
  }, [stats.total, stats.completed])

  const activeTrips = useMemo(() => {
    return trips.filter((t) =>
      ["assigned", "picked_up", "in_transit"].includes(t.status)
    )
  }, [trips])

  const recentAlerts = notifications.slice(0, 3)

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6 p-5 pb-24">
      {/* 1. Hero Header */}
      <div className="group relative overflow-hidden rounded-2xl border bg-gradient-to-br from-cyan-500/15 via-cyan-500/5 to-transparent p-6 transition-all hover:border-cyan-500/30">
        <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-cyan-500/10 blur-3xl transition-all group-hover:bg-cyan-500/20" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-cyan-600 text-white shadow-lg shadow-cyan-500/30">
              <Truck className="h-7 w-7" strokeWidth={2.25} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {greeting}, {user?.employee?.f_name || "Rider"}! 👋
              </h1>
              <p className="text-sm text-muted-foreground">
                You have{" "}
                <span className="font-semibold text-cyan-500">
                  {stats.active}
                </span>{" "}
                active transport{stats.active !== 1 ? "s" : ""} today.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3 rounded-xl border bg-background/60 px-4 py-2.5 backdrop-blur-md transition-all hover:bg-background/80">
              <TrendingUp className="h-5 w-5 text-emerald-500" />
              <div className="flex flex-col leading-tight">
                <span className="text-lg leading-none font-bold">
                  {stats.completed}
                </span>
                <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                  Completed
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border bg-background/60 px-4 py-2.5 backdrop-blur-md transition-all hover:bg-background/80">
              <CircularProgress value={completionRate} />
              <div className="flex flex-col leading-tight">
                <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                  Rate
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Active Transports",
            value: stats.active,
            icon: Truck,
            color: "text-cyan-500",
            bg: "bg-cyan-500/10",
            border: "border-l-cyan-500",
          },
          {
            label: "Completed",
            value: stats.completed,
            icon: CheckCircle2,
            color: "text-emerald-500",
            bg: "bg-emerald-500/10",
            border: "border-l-emerald-500",
          },
          {
            label: "Failed / Cancelled",
            value: stats.failed,
            icon: AlertCircle,
            color: "text-rose-500",
            bg: "bg-rose-500/10",
            border: "border-l-rose-500",
          },
        ].map((stat, i) => (
          <Card
            key={i}
            className={`group relative overflow-hidden border-l-4 ${stat.border} transition-all duration-300 hover:-translate-y-1 hover:shadow-lg`}
          >
            <CardContent className="flex items-center gap-4 p-4">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-full ${stat.bg} ${stat.color} transition-transform group-hover:scale-110`}
              >
                <stat.icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl leading-none font-bold">{stat.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stat.label}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* 3. Active Trip Highlight */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-base">Current Assignments</CardTitle>
              <p className="text-xs text-muted-foreground">
                Manage your active deliveries
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="cursor-pointer text-xs"
              onClick={() => navigate("/rider/trip")}
            >
              View All <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent>
            {activeTrips.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <MapPin className="h-6 w-6" />
                </div>
                <p className="text-sm font-medium">No active transports</p>
                <p className="text-xs text-muted-foreground">
                  New assignments from the PC will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeTrips.slice(0, 3).map((trip) => (
                  <div
                    key={trip.id}
                    className="group flex flex-col gap-2 rounded-xl border bg-muted/20 p-3 transition-all hover:bg-muted/40"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-500/10 text-cyan-500">
                          <Truck className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-mono text-sm font-semibold">
                            {trip.transport_number}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            To: {trip.recipient_name}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <Badge
                          variant="outline"
                          className="border-cyan-500/30 bg-cyan-500/5 text-cyan-600 capitalize"
                        >
                          {trip.status.replace("_", " ")}
                        </Badge>
                        <Link
                          to="/rider/trip"
                          className="flex items-center gap-0.5 text-[10px] font-bold text-cyan-600 hover:underline"
                        >
                          Manage <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 4. Quick Actions & Alerts */}
        <div className="space-y-4 lg:col-span-1">
          <Card className="bg-gradient-to-b from-card to-muted/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                className="group w-full cursor-pointer justify-between transition-all hover:border-cyan-500/50 hover:bg-cyan-500/5"
                variant="outline"
                onClick={() => navigate("/rider/trip")}
              >
                <span className="flex items-center gap-2">
                  <History className="h-4 w-4 text-cyan-500" /> View History
                </span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button
                className="group w-full cursor-pointer justify-between transition-all hover:border-emerald-500/50 hover:bg-emerald-500/5"
                variant="outline"
                onClick={() => navigate("/rider/request")}
              >
                <span className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-emerald-500" /> Submit Item
                  Request
                </span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button
                className="group w-full cursor-pointer justify-between transition-all hover:border-amber-500/50 hover:bg-amber-500/5"
                variant="outline"
                onClick={() => navigate("/rider/notifications")}
              >
                <span className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-amber-500" /> View Alerts
                </span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div>
                <CardTitle className="text-base">Recent Alerts</CardTitle>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 cursor-pointer px-2 text-xs"
                onClick={() => navigate("/rider/notifications")}
              >
                View All
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentAlerts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <Bell className="mb-2 h-8 w-8 text-muted-foreground/30" />
                  <p className="text-xs text-muted-foreground">
                    No new alerts.
                  </p>
                </div>
              ) : (
                recentAlerts.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => {
                      if (!notif.isRead) markAsRead(notif.id)
                      if (notif.link) navigate(notif.link)
                    }}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-2.5 transition-all hover:bg-muted/50 ${!notif.isRead ? "border-l-2 border-l-cyan-500 bg-cyan-500/5" : "bg-transparent"}`}
                  >
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${!notif.isRead ? "bg-cyan-500/10 text-cyan-500" : "bg-muted text-muted-foreground"}`}
                    >
                      {notif.type.includes("trip") ? (
                        <Truck className="h-3.5 w-3.5" />
                      ) : (
                        <Info className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs leading-tight font-semibold">
                        {notif.title}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[10px] text-muted-foreground">
                        {notif.message}
                      </p>
                      <p className="mt-1 text-[9px] font-medium text-muted-foreground">
                        {formatTimeAgo(notif.createdAt)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
