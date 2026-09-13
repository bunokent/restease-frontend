import { useLoaderData, useNavigate } from "react-router-dom"
import { useMemo } from "react"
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
  Target,
  Zap,
} from "lucide-react"
import type { CasketRequest } from "@/types/manufacturing.type"
import { useAuth } from "@/contexts/AuthContext"

const Home = () => {
  const jobs = useLoaderData<CasketRequest[]>() ?? []
  const navigate = useNavigate()
  const { user } = useAuth()

  const fName = user?.employee?.f_name ?? "Carpenter"

  // ─────────────────────────────────────
  // Stats
  // ─────────────────────────────────────
  const stats = useMemo(() => {
    const pending = jobs.filter(
      (j) => j.manufactured_casket?.status === "pending"
    ).length

    const inProgress = jobs.filter(
      (j) => j.manufactured_casket?.status === "carpenter_accepted"
    ).length

    const completedToday = jobs.filter((j) => {
      if (!j.manufactured_casket?.carpented) return false
      const d = new Date(j.manufactured_casket.carpented)
      const today = new Date()
      return (
        d.getDate() === today.getDate() &&
        d.getMonth() === today.getMonth() &&
        d.getFullYear() === today.getFullYear()
      )
    }).length

    const totalCompleted = jobs.filter(
      (j) => j.manufactured_casket?.carpented
    ).length

    const assigned = pending + inProgress

    return { pending, inProgress, completedToday, totalCompleted, assigned }
  }, [jobs])

  // ─────────────────────────────────────
  // Recently completed (last 5)
  // ─────────────────────────────────────
  const recentJobs = useMemo(() => {
    return [...jobs]
      .filter((j) => j.manufactured_casket?.carpented)
      .sort((a, b) => {
        const da = new Date(a.manufactured_casket!.carpented!).getTime()
        const db = new Date(b.manufactured_casket!.carpented!).getTime()
        return db - da
      })
      .slice(0, 5)
  }, [jobs])

  // ─────────────────────────────────────
  // Upcoming deadlines (pending + in-progress, sorted by deadline)
  // ─────────────────────────────────────
  const upcomingDeadlines = useMemo(() => {
    return [...jobs]
      .filter((j) => {
        const s = j.manufactured_casket?.status
        return s === "pending" || s === "carpenter_accepted"
      })
      .filter((j) => j.deadline)
      .sort((a, b) => {
        return (
          new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
        )
      })
      .slice(0, 4)
  }, [jobs])

  // Completion rate (visual motivation)
  const completionRate = useMemo(() => {
    const totalAssigned = jobs.filter((j) => j.manufactured_casket?.created_by)
      .length
    if (totalAssigned === 0) return 0
    return Math.round((stats.totalCompleted / totalAssigned) * 100)
  }, [jobs, stats.totalCompleted])

  return (
    <div className="space-y-6 p-5">
      {/* ── WELCOME BANNER ── */}
      <div className="relative overflow-hidden rounded-xl border bg-gradient-to-br from-orange-500/15 via-orange-500/5 to-transparent p-6">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-orange-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-lg">
              <Hammer className="h-7 w-7" strokeWidth={2.25} />
            </div>
            <div>
              <h1 className="text-2xl font-bold">
                Welcome back, {fName}! 👋
              </h1>
              <p className="text-sm text-muted-foreground">
                You have{" "}
                <span className="font-semibold text-foreground">
                  {stats.assigned}
                </span>{" "}
                active assignment{stats.assigned !== 1 ? "s" : ""} today.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border bg-background/70 px-4 py-2.5 backdrop-blur">
              <TrendingUp className="h-4 w-4 text-green-500" />
              <div className="flex flex-col leading-tight">
                <span className="text-lg font-bold leading-none">
                  {stats.totalCompleted}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Jobs Completed
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg border bg-background/70 px-4 py-2.5 backdrop-blur">
              <Target className="h-4 w-4 text-blue-500" />
              <div className="flex flex-col leading-tight">
                <span className="text-lg font-bold leading-none">
                  {completionRate}%
                </span>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Completion Rate
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── STATS GRID ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="group relative overflow-hidden border-l-4 border-l-yellow-500 transition-all hover:shadow-md">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-yellow-500/10 text-yellow-500">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold leading-none">
                {stats.pending}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Pending Jobs</p>
            </div>
          </CardContent>
        </Card>

        <Card className="group relative overflow-hidden border-l-4 border-l-blue-500 transition-all hover:shadow-md">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10 text-blue-500">
              <Hammer className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold leading-none">
                {stats.inProgress}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                In Progress
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="group relative overflow-hidden border-l-4 border-l-green-500 transition-all hover:shadow-md">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10 text-green-500">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold leading-none">
                {stats.completedToday}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Done Today</p>
            </div>
          </CardContent>
        </Card>

        <Card className="group relative overflow-hidden border-l-4 border-l-purple-500 transition-all hover:shadow-md">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-purple-500/10 text-purple-500">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold leading-none">
                {stats.totalCompleted}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Total Completed
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── MAIN GRID: Deadlines + Quick Actions ── */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Upcoming Deadlines (2 cols) */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-base">Upcoming Deadlines</CardTitle>
              <p className="text-xs text-muted-foreground">
                Jobs that need your attention
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="cursor-pointer text-xs"
              onClick={() => navigate("/carpenter/job-orders")}
            >
              View All
              <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent>
            {upcomingDeadlines.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Calendar className="h-6 w-6" />
                </div>
                <p className="text-sm font-medium">No upcoming deadlines</p>
                <p className="text-xs text-muted-foreground">
                  Accept a job to see it here
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingDeadlines.map((job) => {
                  const deadlineDate = new Date(job.deadline)
                  const daysLeft = Math.ceil(
                    (deadlineDate.getTime() - Date.now()) /
                      (1000 * 60 * 60 * 24)
                  )
                  const isOverdue = daysLeft < 0
                  const isSoon = daysLeft >= 0 && daysLeft <= 3

                  return (
                    <div
                      key={job.id}
                      className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                            isOverdue
                              ? "bg-red-500/10 text-red-500"
                              : isSoon
                                ? "bg-yellow-500/10 text-yellow-500"
                                : "bg-blue-500/10 text-blue-500"
                          }`}
                        >
                          <Clock className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-mono text-xs font-semibold">
                            {job.manufactured_casket?.serial_num ?? "—"}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {job.casket?.type} • {job.casket?.color}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end">
                        <span
                          className={`text-xs font-semibold ${
                            isOverdue
                              ? "text-red-500"
                              : isSoon
                                ? "text-yellow-500"
                                : "text-muted-foreground"
                          }`}
                        >
                          {isOverdue
                            ? "Overdue"
                            : daysLeft === 0
                              ? "Today"
                              : `${daysLeft} day${daysLeft !== 1 ? "s" : ""} left`}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {job.deadline}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions (1 col) */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Quick Actions</CardTitle>
            <p className="text-xs text-muted-foreground">
              Jump to what you need
            </p>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              className="group w-full cursor-pointer justify-between transition-all hover:border-primary"
              variant="outline"
              onClick={() => navigate("/carpenter/job-orders")}
            >
              <span className="flex items-center gap-2">
                <Hammer className="h-4 w-4 text-orange-500" />
                Go to My Jobs
              </span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>

            <Button
              className="group w-full cursor-pointer justify-between transition-all hover:border-primary"
              variant="outline"
              onClick={() => navigate("/carpenter/history")}
            >
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-500" />
                View Full History
              </span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>

            <Button
              className="group w-full cursor-pointer justify-between transition-all hover:border-primary"
              variant="outline"
              onClick={() => navigate("/carpenter/request")}
            >
              <span className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-purple-500" />
                Submit a Request
              </span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* ── RECENTLY COMPLETED ── */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div>
            <CardTitle className="text-base">Recently Completed</CardTitle>
            <p className="text-xs text-muted-foreground">
              Your latest finished caskets
            </p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            className="cursor-pointer text-xs"
            onClick={() => navigate("/carpenter/history")}
          >
            See All
            <ArrowRight className="ml-1 h-3 w-3" />
          </Button>
        </CardHeader>
        <CardContent>
          {recentJobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium">No completed jobs yet</p>
              <p className="text-xs text-muted-foreground">
                Accept a job from My Jobs to get started
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {recentJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-lg border bg-card p-3 transition-all hover:border-green-500/50 hover:shadow-sm"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <Badge
                      variant="secondary"
                      className="bg-green-500/10 text-green-600 dark:text-green-400"
                    >
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Done
                    </Badge>
                  </div>
                  <p className="truncate font-mono text-xs font-semibold">
                    {job.manufactured_casket?.serial_num ?? "—"}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {job.casket?.type}
                  </p>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    {job.manufactured_casket?.carpented
                      ? new Date(
                          job.manufactured_casket.carpented
                        ).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })
                      : "—"}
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