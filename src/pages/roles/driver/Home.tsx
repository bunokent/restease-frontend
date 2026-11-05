import { useMemo } from "react"
import { useLoaderData, useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Truck,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  Calendar,
  Zap,
  Bell,
  Info,
  MapPin,
  History as HistoryIcon,
} from "lucide-react"
import type { IntermentAssignment } from "@/types/case.type"
import { useAuth } from "@/contexts/AuthContext"
import { useNotificationsContext } from "@/contexts/NotificationsContext"

const CircularProgress = ({ value }: { value: number }) => {
  const radius = 20
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (value / 100) * circumference

  return (
    <div className="relative flex h-14 w-14 items-center justify-center">
      <svg className="h-14 w-14 -rotate-90 transform">
        <circle cx="28" cy="28" r={radius} stroke="currentColor" strokeWidth="4" fill="transparent" className="text-muted/30" />
        <circle cx="28" cy="28" r={radius} stroke="currentColor" strokeWidth="4" fill="transparent" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} className="text-teal-500 transition-all duration-1000 ease-out" strokeLinecap="round" />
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

const Home = () => {
  const assignments = useLoaderData<IntermentAssignment[]>() ?? []
  const navigate = useNavigate()
  const { user } = useAuth()
  const { notifications, markAsRead } = useNotificationsContext()

  const fName = user?.employee?.f_name ?? "Driver"
  const hour = new Date().getHours()
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"

  const stats = useMemo(() => {
    const active = assignments.filter((a) => ["assigned", "picked_up", "in_transit"].includes(a.status)).length
    const completedToday = assignments.filter((a) => {
      if (a.status !== "completed" || !a.completed_at) return false
      const d = new Date(a.completed_at)
      const today = new Date()
      return d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear()
    }).length
    const totalCompleted = assignments.filter((a) => a.status === "completed").length
    const failed = assignments.filter((a) => a.status === "failed").length

    return { active, completedToday, totalCompleted, failed }
  }, [assignments])

  const recentAssignments = useMemo(() => {
    return [...assignments]
      .filter((a) => a.status === "completed")
      .sort((a, b) => new Date(b.completed_at ?? 0).getTime() - new Date(a.completed_at ?? 0).getTime())
      .slice(0, 5)
  }, [assignments])

  const activeAssignments = useMemo(() => {
    return [...assignments]
      .filter((a) => ["assigned", "picked_up", "in_transit"].includes(a.status))
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .sort((a: any, b: any) => new Date(a.scheduled_at ?? 0).getTime() - new Date(b.scheduled_at ?? 0).getTime())
      .slice(0, 4)
  }, [assignments])

  const completionRate = useMemo(() => {
    if (assignments.length === 0) return 0
    return Math.round((stats.totalCompleted / assignments.length) * 100)
  }, [assignments.length, stats.totalCompleted])

  const recentAlerts = notifications.slice(0, 3)

  return (
    <div className="space-y-6 p-5">
      <div className="group relative overflow-hidden rounded-2xl border bg-gradient-to-br from-teal-500/15 via-teal-500/5 to-transparent p-6 transition-all hover:border-teal-500/30">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-teal-500/10 blur-3xl transition-all group-hover:bg-teal-500/20" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-teal-600 text-white shadow-lg shadow-teal-500/30">
              <Truck className="h-7 w-7" strokeWidth={2.25} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{greeting}, {fName}! 👋</h1>
              <p className="text-sm text-muted-foreground">
                You have <span className="font-semibold text-teal-500">{stats.active}</span> active assignment{stats.active !== 1 ? "s" : ""} today.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3 rounded-xl border bg-background/60 px-4 py-2.5 backdrop-blur-md transition-all hover:bg-background/80">
              <TrendingUp className="h-5 w-5 text-emerald-500" />
              <div className="flex flex-col leading-tight">
                <span className="text-lg font-bold leading-none">{stats.totalCompleted}</span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Completed</span>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border bg-background/60 px-4 py-2.5 backdrop-blur-md transition-all hover:bg-background/80">
              <CircularProgress value={completionRate} />
              <div className="flex flex-col leading-tight">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Rate</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Active", value: stats.active, icon: AlertCircle, color: "text-amber-500", bg: "bg-amber-500/10", border: "border-l-amber-500" },
          { label: "Completed Today", value: stats.completedToday, icon: CheckCircle2, color: "text-emerald-500", bg: "bg-emerald-500/10", border: "border-l-emerald-500" },
          { label: "Total Trips", value: stats.totalCompleted, icon: Truck, color: "text-teal-500", bg: "bg-teal-500/10", border: "border-l-teal-500" },
          { label: "Failed", value: stats.failed, icon: AlertCircle, color: "text-rose-500", bg: "bg-rose-500/10", border: "border-l-rose-500" },
        ].map((stat, i) => (
          <Card key={i} className={`group relative overflow-hidden border-l-4 ${stat.border} transition-all duration-300 hover:-translate-y-1 hover:shadow-lg`}>
            <CardContent className="flex items-center gap-4 p-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-full ${stat.bg} ${stat.color} transition-transform group-hover:scale-110`}>
                <stat.icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-bold leading-none">{stat.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-base">Upcoming Assignments</CardTitle>
              <p className="text-xs text-muted-foreground">Trips that need your attention</p>
            </div>
            <Button size="sm" variant="ghost" className="cursor-pointer text-xs" onClick={() => navigate("/driver/interment-assignments")}>
              View All <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent>
            {activeAssignments.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Calendar className="h-6 w-6" />
                </div>
                <p className="text-sm font-medium">No upcoming assignments</p>
                <p className="text-xs text-muted-foreground">Trips assigned to you will appear here</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeAssignments.map((assignment) => {
                  const item = assignment as any
                  const scheduledDate = item.scheduled_at ? new Date(item.scheduled_at) : null
                  const daysLeft = scheduledDate ? Math.ceil((scheduledDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0
                  const isOverdue = daysLeft < 0
                  const isSoon = daysLeft >= 0 && daysLeft <= 1

                  return (
                    <div key={assignment.id} className="group flex flex-col gap-2 rounded-xl border bg-muted/20 p-3 transition-all hover:bg-muted/40">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${isOverdue ? "bg-rose-500/10 text-rose-500" : isSoon ? "bg-amber-500/10 text-amber-500" : "bg-teal-500/10 text-teal-500"}`}>
                            <MapPin className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-mono text-sm font-semibold">{item.deceased_name ?? "Interment Assignment"}</p>
                            <p className="truncate text-xs text-muted-foreground">{item.destination ?? "Location TBD"}</p>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end">
                          <span className={`text-xs font-semibold ${isOverdue ? "text-rose-500" : isSoon ? "text-amber-500" : "text-muted-foreground"}`}>
                            {isOverdue ? "Overdue" : daysLeft === 0 ? "Due Today" : `${daysLeft} days left`}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {scheduledDate ? scheduledDate.toLocaleDateString() : "—"}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-1">
          <Card className="bg-gradient-to-b from-card to-muted/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button className="group w-full cursor-pointer justify-between transition-all hover:border-teal-500/50 hover:bg-teal-500/5" variant="outline" onClick={() => navigate("/driver/interment-assignments")}>
                <span className="flex items-center gap-2"><Truck className="h-4 w-4 text-teal-500" /> View Assignments</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button className="group w-full cursor-pointer justify-between transition-all hover:border-amber-500/50 hover:bg-amber-500/5" variant="outline" onClick={() => navigate("/driver/history")}>
                <span className="flex items-center gap-2"><HistoryIcon className="h-4 w-4 text-amber-500" /> View Trip History</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button className="group w-full cursor-pointer justify-between transition-all hover:border-rose-500/50 hover:bg-rose-500/5" variant="outline" onClick={() => navigate("/driver/request")}>
                <span className="flex items-center gap-2"><Zap className="h-4 w-4 text-rose-500" /> Submit a Request</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div>
                <CardTitle className="text-base">Recent Alerts</CardTitle>
              </div>
              <Button size="sm" variant="ghost" className="h-8 cursor-pointer px-2 text-xs" onClick={() => navigate("/driver/notifications")}>
                View All
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentAlerts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <Bell className="h-8 w-8 text-muted-foreground/30 mb-2" />
                  <p className="text-xs text-muted-foreground">No new alerts.</p>
                </div>
              ) : (
                recentAlerts.map((notif) => (
                  <div 
                    key={notif.id} 
                    onClick={() => {
                      if (!notif.isRead) markAsRead(notif.id)
                      if (notif.link) navigate(notif.link)
                    }}
                    className={`flex items-start gap-3 rounded-lg border p-2.5 transition-all hover:bg-muted/50 cursor-pointer ${!notif.isRead ? "border-l-2 border-l-teal-500 bg-teal-500/5" : "bg-transparent"}`}
                  >
                    <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${!notif.isRead ? "bg-teal-500/10 text-teal-500" : "bg-muted text-muted-foreground"}`}>
                      {notif.type.includes("job") ? <Truck className="h-3.5 w-3.5" /> : <Info className="h-3.5 w-3.5" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold leading-tight truncate">{notif.title}</p>
                      <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">{notif.message}</p>
                      <p className="text-[9px] text-muted-foreground mt-1 font-medium">{formatTimeAgo(notif.createdAt)}</p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div>
            <CardTitle className="text-base">Recently Completed Trips</CardTitle>
            <p className="text-xs text-muted-foreground">Your latest successful deliveries</p>
          </div>
          <Button size="sm" variant="ghost" className="cursor-pointer text-xs" onClick={() => navigate("/driver/history")}>
            See All <ArrowRight className="ml-1 h-3 w-3" />
          </Button>
        </CardHeader>
        <CardContent>
          {recentAssignments.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium">No completed trips yet</p>
              <p className="text-xs text-muted-foreground">Accept an assignment to get started</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {recentAssignments.map((assignment) => {
                const item = assignment as any
                return (
                  <div key={assignment.id} className="group relative overflow-hidden rounded-xl border bg-card p-3 transition-all hover:-translate-y-1 hover:border-emerald-500/50 hover:shadow-md">
                    <div className="absolute -right-4 -top-4 h-12 w-12 rounded-full bg-emerald-500/10 blur-xl transition-all group-hover:bg-emerald-500/20" />
                    <div className="mb-2 flex items-center justify-between">
                      <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="mr-1 h-3 w-3" /> Done
                      </Badge>
                    </div>
                    <p className="truncate font-mono text-sm font-semibold">{item.deceased_name ?? "Interment"}</p>
                    <p className="truncate text-xs text-muted-foreground">{item.destination ?? "—"}</p>
                    <p className="mt-2 text-[10px] font-medium text-muted-foreground">
                      {assignment.completed_at ? new Date(assignment.completed_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default Home