import { useMemo } from "react"
import { useLoaderData, useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Hammer,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  Calendar,
  Zap,
  Bell,
  Info,
} from "lucide-react"
import type { CasketRequest } from "@/types/manufacturing.type"
import { useAuth } from "@/contexts/AuthContext"
import { DateRangeFilter } from "@/components/manufacturing/DateRangeFilter"
import { useNotificationsContext } from "@/contexts/NotificationsContext"

const CircularProgress = ({ value }: { value: number }) => {
  const radius = 20
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (value / 100) * circumference

  return (
    <div className="relative flex h-14 w-14 items-center justify-center">
      <svg className="h-14 w-14 -rotate-90 transform">
        <circle cx="28" cy="28" r={radius} stroke="currentColor" strokeWidth="4" fill="transparent" className="text-muted/30" />
        <circle cx="28" cy="28" r={radius} stroke="currentColor" strokeWidth="4" fill="transparent" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} className="text-orange-500 transition-all duration-1000 ease-out" strokeLinecap="round" />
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
  const jobs = useLoaderData<CasketRequest[]>() ?? []
  const navigate = useNavigate()
  const { user } = useAuth()
  const { notifications, markAsRead } = useNotificationsContext()

  const fName = user?.employee?.f_name ?? "Carpenter"
  const hour = new Date().getHours()
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"

  const stats = useMemo(() => {
    const pending = jobs.filter((j) => j.manufactured_casket?.status === "pending").length
    const inProgress = jobs.filter((j) => j.manufactured_casket?.status === "carpenter_accepted").length
    const completedToday = jobs.filter((j) => {
      if (!j.manufactured_casket?.carpented) return false
      const d = new Date(j.manufactured_casket.carpented)
      const today = new Date()
      return d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear()
    }).length
    const totalCompleted = jobs.filter((j) => j.manufactured_casket?.carpented).length
    const assigned = pending + inProgress

    return { pending, inProgress, completedToday, totalCompleted, assigned }
  }, [jobs])

  const recentJobs = useMemo(() => {
    return [...jobs]
      .filter((j) => j.manufactured_casket?.carpented)
      .sort((a, b) => new Date(b.manufactured_casket!.carpented!).getTime() - new Date(a.manufactured_casket!.carpented!).getTime())
      .slice(0, 5)
  }, [jobs])

  const upcomingDeadlines = useMemo(() => {
    return [...jobs]
      .filter((j) => {
        const s = j.manufactured_casket?.status
        return s === "pending" || s === "carpenter_accepted"
      })
      .filter((j) => j.deadline)
      .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
      .slice(0, 4)
  }, [jobs])

  const completionRate = useMemo(() => {
    if (jobs.length === 0) return 0
    return Math.round((stats.totalCompleted / jobs.length) * 100)
  }, [jobs.length, stats.totalCompleted])

  const recentAlerts = notifications.slice(0, 3)

  return (
    <div className="space-y-6 p-5">
      <div className="group relative overflow-hidden rounded-2xl border bg-gradient-to-br from-orange-500/15 via-orange-500/5 to-transparent p-6 transition-all hover:border-orange-500/30">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-orange-500/10 blur-3xl transition-all group-hover:bg-orange-500/20" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-500/30">
              <Hammer className="h-7 w-7" strokeWidth={2.25} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{greeting}, {fName}! 👋</h1>
              <p className="text-sm text-muted-foreground">
                You have <span className="font-semibold text-orange-500">{stats.assigned}</span> active assignment{stats.assigned !== 1 ? "s" : ""} today.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3 rounded-xl border bg-background/60 px-4 py-2.5 backdrop-blur-md transition-all hover:bg-background/80">
              <TrendingUp className="h-5 w-5 text-green-500" />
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

      <DateRangeFilter />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Pending", value: stats.pending, icon: AlertCircle, color: "text-yellow-500", bg: "bg-yellow-500/10", border: "border-l-yellow-500" },
          { label: "In Progress", value: stats.inProgress, icon: Hammer, color: "text-blue-500", bg: "bg-blue-500/10", border: "border-l-blue-500" },
          { label: "Done Today", value: stats.completedToday, icon: CheckCircle2, color: "text-green-500", bg: "bg-green-500/10", border: "border-l-green-500" },
          { label: "Total Done", value: stats.totalCompleted, icon: Clock, color: "text-purple-500", bg: "bg-purple-500/10", border: "border-l-purple-500" },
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
              <CardTitle className="text-base">Upcoming Deadlines</CardTitle>
              <p className="text-xs text-muted-foreground">Jobs that need your attention</p>
            </div>
            <Button size="sm" variant="ghost" className="cursor-pointer text-xs" onClick={() => navigate("/carpenter/job-orders")}>
              View All <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent>
            {upcomingDeadlines.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Calendar className="h-6 w-6" />
                </div>
                <p className="text-sm font-medium">No upcoming deadlines</p>
                <p className="text-xs text-muted-foreground">Accept a job to see it here</p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingDeadlines.map((job) => {
                  const deadlineDate = new Date(job.deadline)
                  const daysLeft = Math.ceil((deadlineDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                  const isOverdue = daysLeft < 0
                  const isSoon = daysLeft >= 0 && daysLeft <= 3
                  const totalDays = 7
                  const daysPassed = Math.max(0, totalDays - Math.max(0, daysLeft))
                  const progressPercent = Math.min(100, (daysPassed / totalDays) * 100)

                  return (
                    <div key={job.id} className="group flex flex-col gap-2 rounded-xl border bg-muted/20 p-3 transition-all hover:bg-muted/40">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${isOverdue ? "bg-red-500/10 text-red-500" : isSoon ? "bg-yellow-500/10 text-yellow-500" : "bg-blue-500/10 text-blue-500"}`}>
                            <Clock className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-mono text-sm font-semibold">{job.manufactured_casket?.serial_num ?? "—"}</p>
                            <p className="truncate text-xs text-muted-foreground">{job.casket?.type} • {job.casket?.color}</p>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end">
                          <span className={`text-xs font-semibold ${isOverdue ? "text-red-500" : isSoon ? "text-yellow-500" : "text-muted-foreground"}`}>
                            {isOverdue ? "Overdue" : daysLeft === 0 ? "Due Today" : `${daysLeft} days left`}
                          </span>
                          <span className="text-[10px] text-muted-foreground">{job.deadline}</span>
                        </div>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                        <div className={`h-full rounded-full transition-all duration-500 ${isOverdue ? "bg-red-500" : isSoon ? "bg-yellow-500" : "bg-blue-500"}`} style={{ width: `${progressPercent}%` }} />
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
              <Button className="group w-full cursor-pointer justify-between transition-all hover:border-orange-500/50 hover:bg-orange-500/5" variant="outline" onClick={() => navigate("/carpenter/job-orders")}>
                <span className="flex items-center gap-2"><Hammer className="h-4 w-4 text-orange-500" /> Go to My Jobs</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button className="group w-full cursor-pointer justify-between transition-all hover:border-blue-500/50 hover:bg-blue-500/5" variant="outline" onClick={() => navigate("/carpenter/history")}>
                <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-blue-500" /> View Full History</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button className="group w-full cursor-pointer justify-between transition-all hover:border-purple-500/50 hover:bg-purple-500/5" variant="outline" onClick={() => navigate("/carpenter/request")}>
                <span className="flex items-center gap-2"><Zap className="h-4 w-4 text-purple-500" /> Submit a Request</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div>
                <CardTitle className="text-base">Recent Alerts</CardTitle>
              </div>
              <Button size="sm" variant="ghost" className="h-8 cursor-pointer px-2 text-xs" onClick={() => navigate("/carpenter/notifications")}>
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
                    className={`flex items-start gap-3 rounded-lg border p-2.5 transition-all hover:bg-muted/50 cursor-pointer ${!notif.isRead ? "border-l-2 border-l-orange-500 bg-orange-500/5" : "bg-transparent"}`}
                  >
                    <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${!notif.isRead ? "bg-orange-500/10 text-orange-500" : "bg-muted text-muted-foreground"}`}>
                      {notif.type.includes("job") ? <Hammer className="h-3.5 w-3.5" /> : <Info className="h-3.5 w-3.5" />}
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
            <CardTitle className="text-base">Recently Completed</CardTitle>
            <p className="text-xs text-muted-foreground">Your latest finished caskets</p>
          </div>
          <Button size="sm" variant="ghost" className="cursor-pointer text-xs" onClick={() => navigate("/carpenter/history")}>
            See All <ArrowRight className="ml-1 h-3 w-3" />
          </Button>
        </CardHeader>
        <CardContent>
          {recentJobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium">No completed jobs yet</p>
              <p className="text-xs text-muted-foreground">Accept a job from My Jobs to get started</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {recentJobs.map((job) => (
                <div key={job.id} className="group relative overflow-hidden rounded-xl border bg-card p-3 transition-all hover:-translate-y-1 hover:border-green-500/50 hover:shadow-md">
                  <div className="absolute -right-4 -top-4 h-12 w-12 rounded-full bg-green-500/10 blur-xl transition-all group-hover:bg-green-500/20" />
                  <div className="mb-2 flex items-center justify-between">
                    <Badge variant="secondary" className="bg-green-500/10 text-green-600 dark:text-green-400">
                      <CheckCircle2 className="mr-1 h-3 w-3" /> Done
                    </Badge>
                  </div>
                  <p className="truncate font-mono text-sm font-semibold">{job.manufactured_casket?.serial_num ?? "—"}</p>
                  <p className="truncate text-xs text-muted-foreground">{job.casket?.type}</p>
                  <p className="mt-2 text-[10px] font-medium text-muted-foreground">
                    {job.manufactured_casket?.carpented ? new Date(job.manufactured_casket.carpented).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default Home