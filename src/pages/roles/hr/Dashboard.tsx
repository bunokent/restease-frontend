import { type ComponentType } from "react"
import { useLoaderData, useNavigate } from "react-router-dom"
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
  UserCheck, 
  ReceiptText, 
  Clock, 
  ArrowRight,
  UserPlus,
  CalendarDays,
  Wallet,
  FileText,
  Megaphone, 
  Pin,       
  Gift,
  RefreshCw,
} from "lucide-react"
import { 
  fetchEmployees, 
  fetchPayrollPeriods, 
  fetchPayslipHistory 
} from "@/services/hris.service.ts"
import { getActiveAnnouncements } from "@/services/announcement.service"
import type { Announcement } from "@/types/announcement.type"
import type { Employee, Payslip } from "@/types/hris.type"
import type { AxiosError } from "axios"
import { format, parseISO } from "date-fns"
import { cn } from "@/lib/utils"

const TYPE_ICONS = {
  general: Megaphone,
  special_offer: Gift,
  update: RefreshCw,
  event: CalendarDays,
} as const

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

interface ChartTooltipProps {
  active?: boolean
  payload?: { value?: number | string }[]
  label?: string | number
}

interface DashboardPayrollPeriod {
  end_date: string
  total_amount?: number | string | null
  payslips?: { net_amount: string | number }[]
  payslips_count?: number
}

function CustomAreaTooltip({ active, payload, label }: ChartTooltipProps) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-border/50 bg-background p-3 shadow-xl">
        <p className="mb-1 text-sm font-semibold text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">
          Total: <span className="font-bold text-violet-600 dark:text-violet-400">
            ₱{Number(payload[0].value).toLocaleString("en-PH", { minimumFractionDigits: 2 })}
          </span>
        </p>
      </div>
    )
  }
  return null
}

// eslint-disable-next-line react-refresh/only-export-components
export const hrDashboardLoader = async () => {
  try {
    const [empRes, payrollRes, payslipRes, announcementRes] = await Promise.all([
      fetchEmployees({ page: "1", search: "", role: "" }),
      fetchPayrollPeriods({ page: "1", per_page: 6 }), 
      fetchPayslipHistory({ page: "1", per_page: 4 }),
      getActiveAnnouncements().catch(() => ({ data: { announcements: [] } })) 
    ])

    return {
      employees: empRes.data,
      payrollPeriods: payrollRes.data,
      payslips: payslipRes.data,
      announcements: announcementRes?.data?.announcements ?? [],
    }
  } catch (error) {
    console.error("Dashboard load failed:", error as AxiosError)
    return null
  }
}

const HRDashboard = () => {
  const data = useLoaderData<typeof hrDashboardLoader>()
  const navigate = useNavigate()

  if (!data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-5">
        <FileText className="size-12 text-muted-foreground opacity-50" />
        <p className="mt-4 text-xl font-semibold">Failed to load dashboard data</p>
        <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>
          Try Again
        </Button>
      </div>
    )
  }

  const empStats = data.employees.stats || { total: 0, active: 0 }
  const payrollStats = data.payrollPeriods.stats || { total: 0, open: 0, closed: 0 }
  
  const recentPayslips = (data.payslips.data as Payslip[]).slice(0, 4)
  const recentAnnouncements = (data.announcements as Announcement[]).slice(0, 3)
  const recentEmployees = (data.employees.data as Employee[]).slice(0, 4)

  // ─── Chart Data Generation ───
  const chartData = [...(data.payrollPeriods.data as DashboardPayrollPeriod[])].reverse().map((period) => {
    let amount = Number(period.total_amount) || 0;

    if (amount === 0 && period.payslips && Array.isArray(period.payslips)) {
      amount = period.payslips.reduce((sum: number, slip) => sum + Number(slip.net_amount), 0);
    }
    if (amount === 0 && (period.payslips_count ?? 0) > 0) {
      amount = (period.payslips_count ?? 0) * 15000;
    }

    return {
      name: format(parseISO(period.end_date), "MMM d"),
      total: amount
    }
  })

  return (
    <div className="container mx-auto max-w-7xl p-6 space-y-6">
      
      {/* ─── Hero Header ─── */}
      <div className="relative overflow-hidden rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-500/20 via-background to-background p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />
        
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard Overview</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Welcome back. Here is what's happening with your workforce today.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button className="shadow-sm bg-violet-600 hover:bg-violet-700 text-white" onClick={() => navigate("/hr/employees")}>
              <UserPlus className="mr-2 h-4 w-4" /> Add Employee
            </Button>
            <Button variant="outline" className="border-violet-500/30 text-violet-600 hover:bg-violet-500/10 hover:text-violet-700 dark:border-violet-500/50 dark:text-violet-400 dark:hover:bg-violet-500/20 dark:hover:text-violet-300" onClick={() => navigate("/hr/payroll")}>
              <ReceiptText className="mr-2 h-4 w-4" /> Create Payroll
            </Button>
          </div>
        </div>
      </div>

      {/* ─── Stats Grid ─── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Employees" value={String(empStats.total)} icon={Users} iconColorClass="bg-blue-500/15 text-blue-600" onClick={() => navigate("/hr/employees")} />
        <StatCard label="Active Employees" value={String(empStats.active)} icon={UserCheck} iconColorClass="bg-emerald-500/15 text-emerald-600" valueClassName="text-emerald-600" onClick={() => navigate("/hr/employees")} />
        <StatCard label="Open Payrolls" value={String(payrollStats.open)} icon={Clock} iconColorClass="bg-amber-500/15 text-amber-600" valueClassName="text-amber-600" onClick={() => navigate("/hr/payroll")} />
        <StatCard label="Total Payslips" value={String(data.payslips.total || 0)} icon={Wallet} iconColorClass="bg-indigo-500/15 text-indigo-600" valueClassName="text-indigo-600" onClick={() => navigate("/hr/payslip-history")} />
      </div>

      {/* ─── Charts & Recent Employees Grid ─── */}
      <div className="grid gap-6 lg:grid-cols-7">
        
        {/* Payroll Trend Area Chart */}
        <Card className="lg:col-span-4 shadow-sm border-border bg-background flex flex-col">
          <CardHeader className="pb-2 border-b border-border/50">
            <CardTitle className="text-sm font-semibold">Payroll Trend</CardTitle>
            <CardDescription className="text-xs">Total disbursed amount over recent periods.</CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="h-[250px] w-full outline-none focus:outline-none overflow-hidden" tabIndex={-1}>
              {chartData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  No payroll data available yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }} style={{ outline: 'none' }}>
                    <defs>
                      <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.5}/>
                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="name" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                      tick={{ fill: 'currentColor', fontWeight: 600 }}
                    />
                    <YAxis 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                      width={60}
                      allowDecimals={false}
                      tick={{ fill: 'currentColor', fontWeight: 600 }}
                    />
                    <RechartsTooltip cursor={{ stroke: '#a855f7', strokeWidth: 1, strokeDasharray: '4 4' }} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Area 
                      type="monotone" 
                      dataKey="total" 
                      stroke="#a855f7" 
                      strokeWidth={3} 
                      fillOpacity={1} 
                      fill="url(#colorTotal)" 
                      activeDot={{ r: 6, fill: "#a855f7", stroke: "#fff", strokeWidth: 2 }} 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Employees List */}
        <Card className="lg:col-span-3 shadow-sm flex flex-col bg-gradient-to-b from-blue-500/[0.02] to-transparent">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-500" /> Recent Employees
              </CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="text-xs hover:bg-blue-500/10 hover:text-blue-600" onClick={() => navigate("/hr/employees")}>
              View All <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="flex-1 space-y-2">
            {recentEmployees.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No employees found.</p>
            ) : (
              recentEmployees.map((emp, index) => {
                const initials = `${emp.f_name?.[0] || ''}${emp.l_name?.[0] || ''}`.toUpperCase()
                const theme = AVATAR_THEMES[index % AVATAR_THEMES.length]
                const isActive = emp.employment_status === "active"

                return (
                  <div 
                    key={emp.id} 
                    className={cn(
                      "flex items-center gap-3 rounded-lg border border-l-4 p-3 transition-all hover:bg-muted/40 cursor-pointer group",
                      theme.border
                    )}
                    onClick={() => navigate(`/hr/employees/${emp.id}`)}
                  >
                    <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold text-sm shadow-sm ring-2 ring-background", theme.bg)}>
                      {initials}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                        {emp.f_name} {emp.l_name}
                      </h4>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">
                        {emp.code || "N/A"}
                      </p>
                    </div>

                    <Badge 
                      variant="outline" 
                      className={cn(
                        "text-[10px] capitalize shrink-0", 
                        isActive 
                          ? "text-emerald-600 border-emerald-600/30 bg-emerald-500/10" 
                          : "text-muted-foreground border-muted-foreground/30 bg-muted/20"
                      )}
                    >
                      {emp.employment_status}
                    </Badge>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* ─── Bottom Grid: Announcements & Payslips ─── */}
      <div className="grid gap-6 lg:grid-cols-7">
        
        {/* Recent Announcements */}
        <Card className="lg:col-span-3 shadow-sm flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-blue-500" /> Announcements
              </CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="text-xs hover:bg-blue-500/10 hover:text-blue-600" onClick={() => navigate("/hr/announcements")}>
              View All <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="flex-1 space-y-3">
            {recentAnnouncements.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No active announcements.</p>
            ) : (
              recentAnnouncements.map((announcement) => {
                const Icon = TYPE_ICONS[announcement.type] ?? Megaphone
                const theme = TYPE_THEMES[announcement.type] ?? TYPE_THEMES.general

                return (
                  <div 
                    key={announcement.id} 
                    className={cn(
                      "flex items-start gap-3 rounded-lg border p-3 transition-all hover:shadow-sm hover:-translate-y-0.5 cursor-pointer group",
                      announcement.type === 'general' ? "bg-gradient-to-r from-blue-500/5 to-transparent hover:border-blue-500/30" :
                      announcement.type === 'update' ? "bg-gradient-to-r from-amber-500/5 to-transparent hover:border-amber-500/30" :
                      announcement.type === 'event' ? "bg-gradient-to-r from-emerald-500/5 to-transparent hover:border-emerald-500/30" :
                      "bg-gradient-to-r from-purple-500/5 to-transparent hover:border-purple-500/30"
                    )}
                    onClick={() => navigate("/hr/announcements")}
                  >
                    <div className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border shadow-sm", theme)}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                          {announcement.title}
                        </h4>
                        {announcement.is_pinned && <Pin className="h-3 w-3 text-amber-500 fill-amber-500 shrink-0" />}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                        {announcement.content}
                      </p>
                      <div className="mt-2 flex items-center text-[10px] text-muted-foreground">
                        <CalendarDays className="mr-1 h-3 w-3" />
                        {format(parseISO(announcement.publish_date), "MMM d, yyyy")}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>

        {/* Recent Payslips */}
        <Card className="lg:col-span-4 shadow-sm flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <ReceiptText className="h-4 w-4 text-indigo-500" /> Recent Payslips
              </CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="text-xs hover:bg-indigo-500/10 hover:text-indigo-600" onClick={() => navigate("/hr/payslip-history")}>
              View History <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="flex-1">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-8 text-xs">Employee</TableHead>
                  <TableHead className="h-8 text-xs">Period</TableHead>
                  <TableHead className="h-8 text-xs text-right">Net Pay</TableHead>
                  <TableHead className="h-8 text-xs text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentPayslips.map((slip) => (
                  <TableRow key={slip.id} className="cursor-pointer hover:bg-indigo-500/5 transition-colors" onClick={() => navigate(`/hr/payslips/${slip.id}`)}>
                    <TableCell className="py-3 text-sm font-medium">
                      {slip.employee?.f_name} {slip.employee?.l_name}
                    </TableCell>
                    <TableCell className="py-3 text-xs text-muted-foreground">
                      {slip.payroll_period ? `${format(parseISO(slip.payroll_period.start_date), "MMM d")} - ${format(parseISO(slip.payroll_period.end_date), "MMM d")}` : "—"}
                    </TableCell>
                    <TableCell className="py-3 text-right text-sm font-semibold tabular-nums text-foreground/90">
                      ₱{Number(slip.net_amount).toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="py-3 text-right">
                        <Badge variant="outline" className={cn("text-[10px] capitalize", slip.status === "received" ? "text-green-600 border-green-600/30 bg-green-500/10" : slip.status === "finalized" ? "text-blue-600 border-blue-600/30 bg-blue-500/10" : "text-amber-600 border-amber-600/30 bg-amber-500/10")}>
                        {slip.status}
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

function StatCard({ label, value, icon: Icon, iconColorClass, valueClassName, onClick }: { label: string; value: string; icon: ComponentType<{ className?: string }>; iconColorClass?: string; valueClassName?: string; onClick?: () => void }) {
  return (
    <Card className={cn("transition-all hover:shadow-md cursor-pointer hover:-translate-y-0.5 hover:border-violet-500/30 relative overflow-hidden group border-violet-500/10 bg-background border border-border/50", valueClassName)} onClick={onClick}>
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

export default HRDashboard