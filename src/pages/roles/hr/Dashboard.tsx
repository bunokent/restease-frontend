import { type ComponentType } from "react"
import {
  useLoaderData,
  useNavigate,
} from "react-router-dom"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx"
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
  ShieldCheck,
  Coins,
  ArrowUpRight,
  UserPlus,
  CalendarDays,
  Wallet,
  FileText,
  Lock 
} from "lucide-react"
import { 
  fetchEmployees, 
  fetchPayrollPeriods, 
  fetchPayslipHistory 
} from "@/services/hris.service.ts"
import type { AxiosError } from "axios"
import { format, parseISO } from "date-fns"
import { cn } from "@/lib/utils"

// ─────────────────────────────────────────────────────────────
// Loader
// ─────────────────────────────────────────────────────────────
// eslint-disable-next-line react-refresh/only-export-components
export const hrDashboardLoader = async () => {
  try {
    // Fetch a small slice of data for recent lists, and use the stats object for counts
    const [empRes, payrollRes, payslipRes] = await Promise.all([
      fetchEmployees({ page: "1", search: "", role: "" }),
      fetchPayrollPeriods({ page: "1", per_page: 3 }),
      fetchPayslipHistory({ page: "1", per_page: 4 })
    ])

    return {
      employees: empRes.data,
      payrollPeriods: payrollRes.data,
      payslips: payslipRes.data,
    }
  } catch (error) {
    console.error("Dashboard load failed:", error as AxiosError)
    return null
  }
}

// ─────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────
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
  const totalPayslips = data.payslips.total || 0
  
  const recentEmployees = data.employees.data.slice(0, 5)
  const recentPeriods = data.payrollPeriods.data.slice(0, 3)
  const recentPayslips = data.payslips.data.slice(0, 4)

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 space-y-6">
      {/* ─── Hero Header ─── */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-primary opacity-20 blur-3xl" />
        
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge variant="outline" className="mb-3 gap-1.5 rounded-full text-xs font-medium bg-background/50 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              HR Workspace
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Dashboard Overview
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Welcome back. Here is a snapshot of your workforce, payroll periods, and recent payslips.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <Button className="cursor-pointer shadow-sm" onClick={() => navigate("/hr/employees")}>
              <UserPlus className="mr-2 h-4 w-4" />
              Add Employee
            </Button>
            <Button variant="outline" className="cursor-pointer" onClick={() => navigate("/hr/payroll")}>
              <ReceiptText className="mr-2 h-4 w-4" />
              Create Payroll
            </Button>
          </div>
        </div>
      </div>

      {/* ─── Stats Grid ─── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Employees"
          value={String(empStats.total)}
          icon={Users}
          onClick={() => navigate("/hr/employees")}
        />
        <StatCard
          label="Active Employees"
          value={String(empStats.active)}
          icon={UserCheck}
          valueClassName="text-green-600 dark:text-green-500"
          onClick={() => navigate("/hr/employees")}
        />
        <StatCard
          label="Open Payrolls"
          value={String(payrollStats.open)}
          icon={Clock}
          valueClassName="text-amber-600 dark:text-amber-500"
          onClick={() => navigate("/hr/payroll")}
        />
        <StatCard
          label="Total Payslips"
          value={String(totalPayslips)}
          icon={Wallet}
          valueClassName="text-blue-600 dark:text-blue-500"
          onClick={() => navigate("/hr/payslip-history")}
        />
      </div>

      {/* ─── Main Grid ─── */}
      <div className="grid gap-6 lg:grid-cols-2">
        
        {/* Recent Employees */}
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                Recent Employees
              </CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="cursor-pointer text-xs" onClick={() => navigate("/hr/employees")}>
              View All <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-8 text-xs">Employee</TableHead>
                  <TableHead className="h-8 text-xs">Code</TableHead>
                  <TableHead className="h-8 text-xs text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentEmployees.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground py-6">
                      No employees found.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentEmployees.map((emp: { id: string | number; f_name: string; l_name: string; code: string; employment_status: string }) => (
                    <TableRow key={emp.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate(`/hr/employees/${emp.id}`)}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                            {emp.f_name[0]}{emp.l_name[0]}
                          </div>
                          <span className="text-sm font-medium">{emp.f_name} {emp.l_name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground font-mono">{emp.code}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant="outline" className={cn(
                          "text-[10px] capitalize",
                          emp.employment_status === "active" ? "text-green-600 border-green-600/30 bg-green-500/10" : "text-muted-foreground"
                        )}>
                          {emp.employment_status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Recent Payroll Periods */}
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                Recent Payroll Periods
              </CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="cursor-pointer text-xs" onClick={() => navigate("/hr/payroll")}>
              View All <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentPeriods.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-6">No payroll periods generated yet.</p>
              ) : (
                recentPeriods.map((period: {
                  id: number | string
                  start_date: string
                  end_date: string
                  status: string
                  payslips_count?: number
                }) => (
                  <div 
                    key={period.id} 
                    className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50 cursor-pointer"
                    onClick={() => navigate(`/hr/payroll/${period.id}`)}
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {format(parseISO(period.start_date), "MMM d")} - {format(parseISO(period.end_date), "MMM d, yyyy")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {period.payslips_count ?? 0} Payslips generated
                      </p>
                    </div>
                    <Badge variant="outline" className={cn(
                      "text-xs",
                      period.status === "closed" ? "text-muted-foreground" : "text-amber-600 border-amber-600/30 bg-amber-500/10"
                    )}>
                      {period.status === "closed" ? <Lock className="mr-1 h-3 w-3" /> : <Clock className="mr-1 h-3 w-3" />}
                      <span className="capitalize">{period.status}</span>
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

      </div>

      {/* ─── Recent Payslips & Quick Links ─── */}
      <div className="grid gap-6 lg:grid-cols-3">
        
        {/* Recent Payslips */}
        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <ReceiptText className="h-4 w-4 text-muted-foreground" />
                Recent Payslips
              </CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="cursor-pointer text-xs" onClick={() => navigate("/hr/payslip-history")}>
              View History <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent>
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
                {recentPayslips.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-6">
                      No payslips generated yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentPayslips.map((slip: {
                    id: number | string
                    employee?: { f_name?: string; l_name?: string } | null
                    payroll_period?: { start_date: string; end_date: string } | null
                    net_amount: number | string
                    status: string
                  }) => (
                    <TableRow key={slip.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate(`/hr/payslips/${slip.id}`)}>
                      <TableCell className="text-sm font-medium">
                        {slip.employee?.f_name} {slip.employee?.l_name}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {slip.payroll_period ? `${format(parseISO(slip.payroll_period.start_date), "MMM d")} - ${format(parseISO(slip.payroll_period.end_date), "MMM d")}` : "—"}
                      </TableCell>
                      <TableCell className="text-right text-sm font-semibold tabular-nums">
                        ₱{Number(slip.net_amount).toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-right">
                         <Badge variant="outline" className={cn(
                          "text-[10px] capitalize",
                          slip.status === "paid" ? "text-green-600 border-green-600/30 bg-green-500/10" : 
                          slip.status === "finalized" ? "text-blue-600 border-blue-600/30 bg-blue-500/10" : 
                          "text-amber-600 border-amber-600/30 bg-amber-500/10"
                        )}>
                          {slip.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Quick Links */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">HR Modules</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button variant="outline" className="w-full justify-between group cursor-pointer" onClick={() => navigate("/hr/employees")}>
              <span className="flex items-center gap-2"><Users className="h-4 w-4 text-blue-500" /> Employees</span>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
            </Button>
            <Button variant="outline" className="w-full justify-between group cursor-pointer" onClick={() => navigate("/hr/roles")}>
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-purple-500" /> Roles & Permissions</span>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
            </Button>
            <Button variant="outline" className="w-full justify-between group cursor-pointer" onClick={() => navigate("/hr/pay-rates")}>
              <span className="flex items-center gap-2"><Coins className="h-4 w-4 text-amber-500" /> Pay Rates</span>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
            </Button>
            <Button variant="outline" className="w-full justify-between group cursor-pointer" onClick={() => navigate("/hr/payroll")}>
              <span className="flex items-center gap-2"><ReceiptText className="h-4 w-4 text-green-500" /> Payroll Periods</span>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
            </Button>
          </CardContent>
        </Card>
      </div>

    </div>
  )
}

function StatCard({
  label,
  value,
  icon: Icon,
  valueClassName,
  onClick,
}: {
  label: string
  value: string
  icon: ComponentType<{ className?: string }>
  valueClassName?: string
  onClick?: () => void
}) {
  return (
    <Card 
      className={cn(
        "transition-all hover:shadow-md",
        onClick && "cursor-pointer hover:border-primary/50"
      )} 
      onClick={onClick}
    >
      <CardContent className="flex items-center gap-4 p-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted/50">
          <Icon className="h-6 w-6 text-muted-foreground" />
        </div>
        <div>
          <p className={cn("text-2xl font-bold leading-none", valueClassName)}>
            {value}
          </p>
          <p className="mt-1 text-xs font-medium text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export default HRDashboard