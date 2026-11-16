import { useEffect, useState, type ComponentType } from "react"
import { useNavigate } from "react-router-dom"
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip as RechartsTooltip
} from "recharts"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import {
  Users,
  Archive,
  MapPin,
  Clock,
  ArrowRight,
  UserPlus,
  CalendarDays,
  Megaphone,
  Pin,
  Gift,
  RefreshCw,
  Loader2
} from "lucide-react"
import { format, parseISO } from "date-fns"
import { cn } from "@/lib/utils"
import { getCache, setCache, DASHBOARD_CACHE_KEYS } from "@/lib/apiCache"

// --- Services ---
import { fetchClients } from "@/services/plan.service"
import { fetchCases} from "@/services/case.service"
import { fetchBodyRetrievals } from "@/services/bodyRetrieval.service"
import { getActiveAnnouncements } from "@/services/announcement.service"
import { fetchCaseTrend } from "@/services/dashboard.service"

// Cache keys
const CACHE_KEYS = DASHBOARD_CACHE_KEYS

// TTL: 10 seconds — fresh enough for a dashboard, instant on revisit
const CACHE_TTL = 10000

const TYPE_ICONS = {
  general: Megaphone,
  special_offer: Gift,
  update: RefreshCw,
  event: CalendarDays,
} as const

// Announcement themes — multi-color per type (mirrors HR dashboard pattern)
const TYPE_THEMES = {
  general: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  special_offer: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  update: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  event: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
} as const

const AVATAR_THEMES = [
  { bg: "bg-blue-500/15 text-blue-600 dark:text-blue-400", border: "border-l-blue-500" },
  { bg: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400", border: "border-l-emerald-500" },
  { bg: "bg-violet-500/15 text-violet-600 dark:text-violet-400", border: "border-l-violet-500" },
  { bg: "bg-amber-500/15 text-amber-600 dark:text-amber-400", border: "border-l-amber-500" },
  { bg: "bg-rose-500/15 text-rose-600 dark:text-rose-400", border: "border-l-rose-500" },
]

// Safe date formatter that never throws
const safeFormatDate = (dateString: string | null | undefined, fallback = "—"): string => {
  if (!dateString) return fallback
  try {
    return format(parseISO(dateString), "MMM d")
  } catch {
    return fallback
  }
}

const safeFormatDateFull = (dateString: string | null | undefined, fallback = "—"): string => {
  if (!dateString) return fallback
  try {
    return format(parseISO(dateString), "MMM d, yyyy")
  } catch {
    return fallback
  }
}

const extractData = (res: any): { items: any[]; stats: Record<string, number>; total: number } => {
  if (!res) return { items: [], stats: {}, total: 0 }

  let body = (res.data !== undefined && res.status === 200) ? res.data : res
  if (body?.data !== undefined && !Array.isArray(body.data) && typeof body.data === 'object') {
    body = body.data
  }

  let items = []
  let total = 0
  let stats = {}

  if (body && Array.isArray(body.data)) {
    items = body.data
    total = body.total || items.length
    stats = body.stats || {}
  } else if (Array.isArray(body)) {
    items = body
    total = body.length
  } else if (body?.data?.data && Array.isArray(body.data.data)) {
    items = body.data.data
    total = body.data.total || items.length
    stats = body.data.stats || {}
  }

  return { items, stats, total }
}

const Home = () => {
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalClients: 0,
    activeCases: 0,
    pendingRetrievals: 0,
    totalRetrievals: 0,
  })
  const [recentClients, setRecentClients] = useState<any[]>([])
  const [recentCases, setRecentCases] = useState<any[]>([])
  const [caseTrend, setCaseTrend] = useState<any[]>([])
  const [chartLoading, setChartLoading] = useState(true)
  const [announcements, setAnnouncements] = useState<any[]>([])

  useEffect(() => {
    let isMounted = true

    const loadData = async () => {
      // ── 1. CACHE FIRST: Show cached data instantly (0ms) ──
      const cachedClients = getCache<any>(CACHE_KEYS.clients)
      const cachedCases = getCache<any>(CACHE_KEYS.cases)
      const cachedRetrievals = getCache<any>(CACHE_KEYS.retrievals)
      const cachedAnnouncements = getCache<any>(CACHE_KEYS.announcements)

      const hasCache = cachedClients && cachedCases && cachedRetrievals && cachedAnnouncements

      if (hasCache && isMounted) {
        const cStats = (cachedCases.stats || {})
        const rStats = (cachedRetrievals.stats || {})
        setStats({
          totalClients: cachedClients.total,
          activeCases: Number(cStats.ongoing || 0) + Number(cStats.pending || 0),
          pendingRetrievals: Number(rStats.pending_profiles || 0),
          totalRetrievals: cachedRetrievals.total,
        })
        setRecentClients(cachedClients.items.slice(0, 4))
        setRecentCases(cachedCases.items)
        const annArray = cachedAnnouncements.items || []
        setAnnouncements(Array.isArray(annArray) ? annArray.slice(0, 3) : [])
        if (isMounted) setLoading(false)
      }

      // ── 2. BACKGROUND REFRESH: Fetch fresh data ──
      try {
        const [clientsRes, casesRes, retrievalsRes, annRes] = await Promise.all([
          fetchClients("?page=1&per_page=5").catch(e => e),
          fetchCases("?page=1&per_page=30").catch(e => e),
          fetchBodyRetrievals("?page=1").catch(e => e),
          getActiveAnnouncements().catch(e => e),
        ])

        if (!isMounted) return

        const clientsData = extractData(clientsRes)
        const casesData = extractData(casesRes)
        const retrievalsData = extractData(retrievalsRes)
        const annData = extractData(annRes)

        // Cache the fresh results
        setCache(CACHE_KEYS.clients, clientsData, CACHE_TTL)
        setCache(CACHE_KEYS.cases, casesData, CACHE_TTL)
        setCache(CACHE_KEYS.retrievals, retrievalsData, CACHE_TTL)
        setCache(CACHE_KEYS.announcements, annData, CACHE_TTL)

        const cStats = casesData.stats || {}
        const rStats = retrievalsData.stats || {}

        setStats({
          totalClients: clientsData.total,
          activeCases: Number(cStats.ongoing || 0) + Number(cStats.pending || 0),
          pendingRetrievals: Number(rStats.pending_profiles || 0),
          totalRetrievals: retrievalsData.total,
        })

        setRecentClients(clientsData.items.slice(0, 4))
        setRecentCases(casesData.items)

        const annArray = annRes?.data?.announcements || annRes?.data?.data?.announcements || annData.items || []
        setAnnouncements(Array.isArray(annArray) ? annArray.slice(0, 3) : [])

        // ── Case Volume Trend (dedicated API endpoint, no pagination limit) ──
        try {
          const trendRes = await fetchCaseTrend().catch(() => [])
          if (isMounted) {
            const grouped = (trendRes ?? []).reduce((acc: Record<string, number>, curr: any) => {
              if (!curr.created_at) return acc
              const date = format(parseISO(curr.created_at), "MMM d")
              acc[date] = (acc[date] || 0) + 1
              return acc
            }, {})

            let trend = Object.keys(grouped).map(date => ({
              name: date,
              cases: grouped[date]
            })).reverse()

            if (trend.length === 0) {
              trend = [{ name: "Jan 1", cases: 0 }, { name: "Today", cases: 0 }]
            } else if (trend.length === 1) {
              trend = [{ name: "Start", cases: 0 }, ...trend]
            }

            setCaseTrend(trend)
            setChartLoading(false)
          }
        } catch (err) {
          console.error("Failed to load case trend", err)
          if (isMounted) {
            setCaseTrend([{ name: "Jan 1", cases: 0 }, { name: "Today", cases: 0 }])
            setChartLoading(false)
          }
        }
      } catch (error) {
        console.error("❌ Dashboard Fetch Error:", error)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadData()
    return () => { isMounted = false }
  }, [])

  // ─── Chart Data (from dedicated case-trend API) ───

  return (
    <div className="container mx-auto max-w-7xl p-6 space-y-6">

      {/* ─── 1. Hero Header ─── */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 via-background to-background p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-emerald-500 opacity-20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-emerald-500 opacity-10 blur-3xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Frontdesk Overview</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Welcome back. Here is a snapshot of your operations today.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button className="shadow-sm bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => navigate("/frontdesk/clients/create")}>
              <UserPlus className="mr-2 h-4 w-4" /> New Client
            </Button>
            <Button variant="outline" className="bg-background/50 backdrop-blur border-emerald-500/20 hover:bg-emerald-500/10 hover:text-emerald-600" onClick={() => navigate("/frontdesk/cases/new")}>
              <Archive className="mr-2 h-4 w-4 text-emerald-600" /> File Case
            </Button>
          </div>
        </div>
      </div>

      {/* ─── Stats Grid ─── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Clients" value={String(stats.totalClients)} icon={Users} iconColorClass="bg-blue-500/15 text-blue-600 dark:text-blue-400" valueClassName="text-blue-600 dark:text-blue-400" onClick={() => navigate("/frontdesk/clients")} />
        <StatCard label="Active Cases" value={String(stats.activeCases)} icon={Archive} iconColorClass="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" valueClassName="text-emerald-600 dark:text-emerald-400" onClick={() => navigate("/frontdesk/cases")} />
        <StatCard label="Pending Retrievals" value={String(stats.pendingRetrievals)} icon={MapPin} iconColorClass="bg-amber-500/15 text-amber-600 dark:text-amber-400" valueClassName="text-amber-600 dark:text-amber-400" onClick={() => navigate("/frontdesk/body-retrievals")} />
        <StatCard label="Total Retrievals" value={String(stats.totalRetrievals)} icon={Clock} iconColorClass="bg-violet-500/15 text-violet-600 dark:text-violet-400" valueClassName="text-violet-600 dark:text-violet-400" onClick={() => navigate("/frontdesk/body-retrievals")} />
      </div>

      {/* ─── Charts & Recent Clients Grid ─── */}
      <div className="grid gap-6 lg:grid-cols-7">

        {/* Case Volume Area Chart */}
        <Card className="lg:col-span-4 shadow-sm border-emerald-500/20 bg-gradient-to-b from-emerald-500/[0.02] to-transparent flex flex-col">
          <CardHeader className="pb-2 border-b border-emerald-500/20">
            <CardTitle className="text-base font-semibold text-foreground">Case Volume Trend</CardTitle>
            <CardDescription className="text-xs text-muted-foreground">Recent funeral cases filed over time</CardDescription>
          </CardHeader>
          <CardContent className="pt-2 outline-none flex-1">
            <div className="h-[250px] w-full outline-none focus:outline-none" tabIndex={-1}>
              {chartLoading ? (
                <div className="h-full flex items-center justify-center animate-pulse text-muted-foreground text-sm">Loading chart...</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={caseTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} style={{ outline: 'none' }}>
                    <defs>
                      <linearGradient id="colorCases" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.5}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#ffffff' }} />
                    <YAxis fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#ffffff' }} allowDecimals={false} />
                    <RechartsTooltip cursor={{ stroke: '#10b981', strokeWidth: 1, strokeDasharray: '4 4' }} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Area type="monotone" dataKey="cases" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorCases)" activeDot={{ r: 6, fill: "#10b981", stroke: "#fff", strokeWidth: 2 }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Clients List */}
        <Card className="lg:col-span-3 shadow-sm flex flex-col border-emerald-500/20 bg-gradient-to-b from-emerald-500/[0.02] to-transparent">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-emerald-500/20">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-emerald-500" /> Recent Clients
              </CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="text-xs hover:bg-emerald-500/10 hover:text-emerald-600" onClick={() => navigate("/frontdesk/clients")}>
              View All <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="flex-1 space-y-2">
            {loading ? (
              <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-emerald-500" /></div>
            ) : recentClients.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No clients found.</p>
            ) : (
              recentClients.map((client: any, index: number) => {
                const initials = `${client.f_name?.[0] || ''}${client.l_name?.[0] || ''}`.toUpperCase()
                const theme = AVATAR_THEMES[index % AVATAR_THEMES.length]
                const isActive = client.status === "active"

                return (
                  <div
                    key={client.id}
                    className={cn(
                      "flex items-center gap-3 rounded-lg border border-l-4 p-3 transition-all hover:bg-muted/40 cursor-pointer group",
                      theme.border
                    )}
                    onClick={() => navigate(`/frontdesk/clients`)}>
                    <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold text-sm shadow-sm ring-2 ring-background", theme.bg)}>
                      {initials}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                        {client.f_name} {client.l_name}
                      </h4>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {client.contact_number || "No contact"}
                      </p>
                    </div>

                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px] capitalize shrink-0",
                        isActive
                          ? "text-emerald-600 dark:text-emerald-400 border-emerald-600/30 dark:border-emerald-400/30 bg-emerald-500/10 dark:bg-emerald-900/20"
                          : "text-muted-foreground border-muted-foreground/30 bg-muted/20"
                      )}
                    >
                      {client.status}
                    </Badge>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* ─── Bottom Grid: Announcements & Recent Cases ─── */}
      <div className="grid gap-6 lg:grid-cols-7">

        {/* Recent Announcements */}
        <Card className="lg:col-span-3 shadow-sm border-emerald-500/20 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-emerald-500/20">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-emerald-500" /> Announcements
              </CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="text-xs hover:bg-emerald-500/10 hover:text-emerald-600" onClick={() => navigate("/frontdesk/announcements")}>
              View All <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="flex-1 space-y-3">
            {announcements.map((announcement: any) => {
              const Icon = TYPE_ICONS[announcement.type as keyof typeof TYPE_ICONS] ?? Megaphone
              const theme = TYPE_THEMES[announcement.type as keyof typeof TYPE_THEMES] ?? TYPE_THEMES.general

              return (
                <div
                  key={announcement.id}
                  className={cn(
                    "flex items-start gap-3 rounded-lg border p-3 transition-all hover:shadow-sm hover:-translate-y-0.5 cursor-pointer group",
                    announcement.type === 'general' ? "bg-gradient-to-r from-emerald-500/5 to-transparent hover:border-emerald-500/30" :
                    announcement.type === 'update' ? "bg-gradient-to-r from-amber-500/5 to-transparent hover:border-amber-500/30" :
                    announcement.type === 'event' ? "bg-gradient-to-r from-emerald-500/5 to-transparent hover:border-emerald-500/30" :
                    "bg-gradient-to-r from-purple-500/5 to-transparent hover:border-purple-500/30"
                  )}
                  onClick={() => navigate("/frontdesk/announcements")}>
                  <div className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border shadow-sm", theme)}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                        {announcement.title}
                      </h4>
                      {announcement.is_pinned && <Pin className="h-3 w-3 text-emerald-500 fill-emerald-500 shrink-0" />}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                      {announcement.content}
                    </p>
                    <div className="mt-2 flex items-center text-[10px] text-muted-foreground">
                      <CalendarDays className="mr-1 h-3 w-3" />
                      {safeFormatDateFull(announcement.publish_date)}
                    </div>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Recent Cases Table */}
        <Card className="lg:col-span-4 shadow-sm border-emerald-500/20 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-emerald-500/20">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Archive className="h-4 w-4 text-emerald-500" /> Recent Funeral Cases
              </CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="text-xs hover:bg-emerald-500/10 hover:text-emerald-600" onClick={() => navigate("/frontdesk/cases")}>
              View All <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="flex-1">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-8 text-xs text-emerald-600 dark:text-emerald-400">Case No.</TableHead>
                  <TableHead className="h-8 text-xs text-muted-foreground">Deceased</TableHead>
                  <TableHead className="h-8 text-xs text-right text-muted-foreground">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentCases.slice(0, 5).map((c: any) => (
                  <TableRow key={c.id} className="cursor-pointer hover:bg-emerald-500/5 transition-colors border-b border-emerald-500/50" onClick={() => navigate(`/frontdesk/cases`)}>
                    <TableCell className="py-3 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                      {c.case_number || "N/A"}
                    </TableCell>
                    <TableCell className="py-3 text-sm font-medium text-foreground">
                      {(c.deceased_profile?.f_name || "")} {(c.deceased_profile?.l_name || "")}
                    </TableCell>
                    <TableCell className="py-3 text-right">
                      <Badge variant="outline" className={cn("text-[10px] capitalize",
                        c.status === "completed" ? "text-blue-600 dark:text-blue-400 border-blue-600/30 dark:border-blue-400/30 bg-blue-500/10 dark:bg-blue-900/20" :
                        c.status === "ongoing" ? "text-emerald-600 dark:text-emerald-400 border-emerald-600/30 dark:border-emerald-400/30 bg-emerald-500/10 dark:bg-emerald-900/20" :
                        "text-emerald-600 dark:text-emerald-400 border-emerald-600/30 dark:border-emerald-400/30 bg-emerald-500/10 dark:bg-emerald-900/20"
                      )}>
                        {c.status || "—"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Stat Card Component
// ─────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, iconColorClass, valueClassName, onClick }: { label: string; value: string; icon: ComponentType<{ className?: string }>; iconColorClass?: string; valueClassName?: string; onClick?: () => void }) {
  return (
    <Card className={cn("transition-all hover:shadow-md cursor-pointer hover:-translate-y-0.5 hover:border-emerald-500/30 relative overflow-hidden group border-emerald-500/10 bg-background", valueClassName)} onClick={onClick}>
      <div className={cn("absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-500 bg-gradient-to-br", iconColorClass?.split(' ')[0])} />

      <CardContent className="flex items-center gap-4 p-5 relative z-10">
        <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-110 shadow-sm", iconColorClass)}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className={cn("text-2xl font-bold leading-none tracking-tight", valueClassName)}>{value}</p>
          <p className="mt-1 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export default Home
