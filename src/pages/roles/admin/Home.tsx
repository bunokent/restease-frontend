import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { AdminPermission } from "@/constants/Permissions"
import { format, parseISO } from "date-fns"
import {
  loadTier12,
  type AdminTier12,
} from "@/services/admin-dashboard.service"

// Fast Services for instant card updates
import { fetchPendingPOCount } from "@/services/purchasing.service"
import { fetchItemsLowStockCount, fetchCasketsOutOfStockCount } from "@/services/inventory.service"
import { fetchUnverifiedEmployeesCount } from "@/services/hris.service"

// Real Services for Analytics
import { fetchFuneralCase } from "@/services/case.service"
import { fetchAllPO } from "@/services/purchasing.service"

// UI Components
import { Hero, type HeroAction } from "@/components/admin/dashboard/Hero"
import { AttentionStrip, type AttentionItem } from "@/components/admin/dashboard/AttentionStrip"
import { PrimaryCards } from "@/components/admin/dashboard/PrimaryCards"
import { RecentCasesTable } from "@/components/admin/dashboard/RecentCasesTable"
import { StockDonut } from "@/components/admin/dashboard/StockDonut"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell, AreaChart, Area
} from "recharts"

// Icons
import { 
  Boxes, 
  ReceiptText, 
  UserCheck, 
  Users, 
  Warehouse, 
  BarChart3, 
  LineChart,
  ShoppingCart,
  Wallet,
  CalendarDays,
  Factory,
  ShieldCheck,
  ArrowRight
} from "lucide-react"

// Helper to extract arrays safely from Laravel paginators
const extractList = (res: any): any[] => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.data?.data)) return res.data.data;
  return [];
};

// Helper to safely extract numbers
const extractNum = (res: any): number => {
  if (typeof res === "number") return res;
  if (typeof res?.data === "number") return res.data;
  if (typeof res?.data?.data === "number") return res.data.data;
  return 0;
}

// Empty fallback state for instant 0.1s render
const emptySource = { data: null, loading: false, error: false }
const defaultTier12: AdminTier12 = {
  cases: emptySource,
  clients: emptySource,
  employees: emptySource,
  payrollPeriods: emptySource,
  purchaseOrders: emptySource,
  wakeSchedule: emptySource,
  bodyRetrievals: emptySource,
  vehicles: emptySource,
  counts: { pendingPO: 0, lowStockItems: 0, unverifiedEmployees: 0 },
  casketStats: { total: 0, healthy: 0, low: 0, out: 0 }
}

export default function AdminHome() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const userPermissions = user?.permissions?.map((p) => p.name) || []

  const can = (permission: string | null) => {
    if (!permission) return true
    return userPermissions.includes(permission)
  }

  // ── State ──────────────────────────────────────────────────────────
  const [tier12, setTier12] = useState<AdminTier12>(defaultTier12)
  
  // Analytics State
  const [analyticsData, setAnalyticsData] = useState({
    manufacturing: [] as any[],
    financials: [] as any[],
    caseTrend: [] as any[],
    poTrend: [] as any[],
    isLoading: true
  })

  // ── Initial Load ──────────────────────────────
  useEffect(() => {
    let mounted = true
    
    // 1. FAST FETCH: Update the top cards instantly (0.5s)
    fetchPendingPOCount().then(res => {
      if (mounted) setTier12(prev => ({ ...prev, counts: { ...prev.counts, pendingPO: extractNum(res) } }))
    }).catch(console.error)

    fetchUnverifiedEmployeesCount().then(res => {
      if (mounted) setTier12(prev => ({ ...prev, counts: { ...prev.counts, unverifiedEmployees: extractNum(res) } }))
    }).catch(console.error)

    fetchItemsLowStockCount().then(res => {
      if (mounted) setTier12(prev => ({ ...prev, counts: { ...prev.counts, lowStockItems: extractNum(res) } }))
    }).catch(console.error)

    fetchCasketsOutOfStockCount().then(res => {
      if (mounted) setTier12(prev => ({ ...prev, casketStats: { ...prev.casketStats, out: extractNum(res) } }))
    }).catch(console.error)

    // 2. HEAVY FETCH: Load tables, charts, and remaining stats in the background
    loadTier12().then((data) => {
      if (mounted) setTier12(prev => ({ ...prev, ...data }))
    }).catch(console.error)

    // 3. ANALYTICS FETCH: Load the 4 charts
    const loadAnalytics = async () => {
      try {
        const [casesRes, poRes, mfgRes] = await Promise.all([
          fetchFuneralCase("").catch(() => null),
          fetchAllPO({ status: "all", page: "1", search: "" }).catch(() => null),
          import("@/services/manufacturing.service").then(m => m.fetchJobOrders?.() || m.fetchCaskets()).catch(() => null)
        ])

        // --- 1. Case Volume Trend ---
        const cases = extractList(casesRes);
        const groupedCases = cases.reduce((acc: Record<string, number>, curr: any) => {
          if (!curr.created_at) return acc;
          const date = format(parseISO(curr.created_at), "MMM d");
          acc[date] = (acc[date] || 0) + 1;
          return acc;
        }, {})
        
        let caseTrend = Object.keys(groupedCases).map(date => ({
          name: date,
          cases: groupedCases[date]
        })).reverse()
        
        if (caseTrend.length === 0) {
          caseTrend = [{ name: "Jan 1", cases: 0 }, { name: "Today", cases: 0 }]
        } else if (caseTrend.length === 1) {
          caseTrend = [{ name: "Start", cases: 0 }, ...caseTrend]
        }

        // --- 2. Purchase Order Trend ---
        const pos = extractList(poRes);
        let poTrend = [...pos]
          .reverse()
          .slice(-6)
          .map((po: any, index: number) => ({
            name: `PO ${index + 1}`,
            total: Number(po.total) || 0
          }))
          
        if (poTrend.length === 0) {
          poTrend = [{ name: "Start", total: 0 }, { name: "Today", total: 0 }]
        } else if (poTrend.length === 1) {
          poTrend = [{ name: "Start", total: 0 }, ...poTrend]
        }

        // --- 3. Manufacturing Pipeline ---
        const jobs = extractList(mfgRes);
        const pipelineCounts = {
          pending: 0, carpenter_accepted: 0, carpented: 0, painter_accepted: 0, painted: 0, designer_accepted: 0, done: 0
        };

        jobs.forEach((j: any) => {
          const s = j.manufactured_casket?.status;
          if (s && s in pipelineCounts) {
            pipelineCounts[s as keyof typeof pipelineCounts]++;
          }
        });

        const mfgChart = [
          { name: "Pending", count: pipelineCounts.pending, fill: "#f59e0b" },
          { name: "Carpenter Accepted", count: pipelineCounts.carpenter_accepted, fill: "#60a5fa" },
          { name: "Carpented", count: pipelineCounts.carpented, fill: "#3b82f6" },
          { name: "Painter Accepted", count: pipelineCounts.painter_accepted, fill: "#a78bfa" },
          { name: "Painted", count: pipelineCounts.painted, fill: "#8b5cf6" },
          { name: "Designer Accepted", count: pipelineCounts.designer_accepted, fill: "#f472b6" },
          { name: "Done", count: pipelineCounts.done, fill: "#10b981" },
        ];

        // --- 4. Financial Distribution ---
        const totalPOAmount = pos.reduce((sum, p) => sum + (Number(p.total) || 0), 0);
        const financialChart = [
          { name: "Disbursed", amount: 0, fill: "#10b981" },
          { name: "POs", amount: totalPOAmount, fill: "#3b82f6" },
          { name: "Payroll", amount: 0, fill: "#8b5cf6" },
        ]

        if (mounted) {
          setAnalyticsData({
            manufacturing: mfgChart,
            financials: financialChart,
            caseTrend: caseTrend,
            poTrend: poTrend,
            isLoading: false
          })
        }
      } catch (err) {
        console.error("Failed to load analytics", err)
        if (mounted) setAnalyticsData(prev => ({ ...prev, isLoading: false }))
      }
    }

    loadAnalytics()
    return () => { mounted = false }
  }, [])

  // ── Hero Actions ───────────────────────────────────────────────────
  const heroActions: HeroAction[] = []
  if (can(AdminPermission.CAN_MANAGE_CLIENTS)) {
    heroActions.push({ label: "New Client", icon: Users, onClick: () => navigate("/admin/clients"), variant: "default" })
  }
  if (can(AdminPermission.CAN_REVIEW_PURCHASE_ORDERS)) {
    heroActions.push({ label: "Review POs", icon: ReceiptText, onClick: () => navigate("/admin/purchase-orders"), variant: "outline" })
  }

  // ── Attention Strip ────────────────────────────────────────────────
  const attentionItems: AttentionItem[] = [
    { key: "po", label: "Pending POs", count: tier12.counts.pendingPO, icon: ReceiptText, severity: "warning", onClick: () => navigate("/admin/purchase-orders") },
    { key: "unverified", label: "Unverified Employees", count: tier12.counts.unverifiedEmployees, icon: UserCheck, severity: "info", onClick: () => navigate("/admin/employees") },
    { key: "lowstock", label: "Low-Stock Items", count: tier12.counts.lowStockItems, icon: Warehouse, severity: "warning", onClick: () => navigate("/admin/inventory/items") },
    { key: "outofstock", label: "Out-of-Stock Caskets", count: tier12.casketStats.out, icon: Boxes, severity: "danger", onClick: () => navigate("/admin/inventory/caskets") },
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6 pb-20">
      <Hero actions={heroActions} />

      <AttentionStrip items={attentionItems} />

      <PrimaryCards data={tier12} navigate={navigate} />

      {/* ── Statistics & Analytics Module (2x2 Grid) ─────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          <BarChart3 className="h-5 w-5 text-indigo-500" />
          <h2 className="text-lg font-semibold tracking-tight">Business Analytics</h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Chart 1: Case Volume Trend */}
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Case Volume Trend</CardTitle>
              <CardDescription className="text-xs">Recent funeral cases filed over time.</CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-[250px] w-full outline-none focus:outline-none" tabIndex={-1}>
                {analyticsData.isLoading ? (
                  <div className="h-full flex items-center justify-center animate-pulse text-muted-foreground text-sm">Loading chart...</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analyticsData.caseTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} style={{ outline: 'none' }}>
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

          {/* Chart 2: PO Trend */}
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Purchase Order Trend</CardTitle>
              <CardDescription className="text-xs">Recent order amounts from suppliers.</CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-[250px] w-full outline-none focus:outline-none" tabIndex={-1}>
                {analyticsData.isLoading ? (
                  <div className="h-full flex items-center justify-center animate-pulse text-muted-foreground text-sm">Loading chart...</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analyticsData.poTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }} style={{ outline: 'none' }}>
                      <defs>
                        <linearGradient id="colorPO" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.5}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#ffffff' }} />
                      <YAxis width={60} fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#ffffff' }} tickFormatter={(val) => val === 0 ? '0' : `₱${val/1000}k`} />
                      <RechartsTooltip cursor={{ stroke: '#3b82f6', strokeWidth: 1, strokeDasharray: '4 4' }} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                      <Area type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorPO)" activeDot={{ r: 6, fill: "#3b82f6", stroke: "#fff", strokeWidth: 2 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Chart 3: Manufacturing Pipeline */}
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Manufacturing Pipeline</CardTitle>
              <CardDescription className="text-xs">Casket production status breakdown.</CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-[300px] w-full outline-none focus:outline-none" tabIndex={-1}>
                {analyticsData.isLoading ? (
                  <div className="h-full flex items-center justify-center animate-pulse text-muted-foreground text-sm">Loading chart...</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analyticsData.manufacturing} margin={{ top: 10, right: 10, left: -20, bottom: 40 }} style={{ outline: 'none' }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="name" 
                        fontSize={11} 
                        tickLine={false} 
                        axisLine={false} 
                        tick={{ fill: '#ffffff' }} 
                        interval={0} 
                        angle={-35} 
                        textAnchor="end" 
                        height={60}
                      />
                      <YAxis fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#ffffff' }} allowDecimals={false} />
                      <RechartsTooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {analyticsData.manufacturing.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Chart 4: Financials */}
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Financial Distribution</CardTitle>
              <CardDescription className="text-xs">Cash flow across major operations.</CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-[300px] w-full outline-none focus:outline-none" tabIndex={-1}>
                {analyticsData.isLoading ? (
                  <div className="h-full flex items-center justify-center animate-pulse text-muted-foreground text-sm">Loading chart...</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analyticsData.financials} margin={{ top: 10, right: 10, left: 10, bottom: 0 }} layout="vertical" style={{ outline: 'none' }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                      <XAxis type="number" fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#ffffff' }} tickFormatter={(val) => `₱${val / 1000}k`} />
                      <YAxis dataKey="name" type="category" fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#ffffff' }} width={80} />
                      <RechartsTooltip cursor={{ fill: 'transparent' }} formatter={(val: any) => `₱${Number(val).toLocaleString()}`} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                      <Bar dataKey="amount" radius={[0, 4, 4, 0]} barSize={32}>
                        {analyticsData.financials.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Trends & Inventory Row ─────────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-7">
        <div className="lg:col-span-3">
          <RecentCasesTable
            source={tier12.cases}
            onViewAll={() => navigate("/admin/cases")}
            onOpen={(id) => navigate(`/admin/cases/${id}`)}
          />
        </div>
        
        <div className="lg:col-span-4 grid gap-6 sm:grid-cols-2">
          <StockDonut
            title="Item Inventory"
            description="Stock levels."
            icon={Warehouse}
            iconClassName="text-blue-500"
            healthy={0}
            low={tier12.counts.lowStockItems}
            out={0} 
            error={false} 
            onClick={() => navigate("/admin/inventory/items")}
          />
          <StockDonut
            title="Casket Inventory"
            description="Production stock."
            icon={Boxes}
            iconClassName="text-indigo-500"
            healthy={tier12.casketStats.healthy} 
            low={tier12.casketStats.low}
            out={tier12.casketStats.out}
            restockable={0}
            error={false} 
            onClick={() => navigate("/admin/inventory/caskets")}
          />
        </div>
      </div>

      {/* ── Operations Hub (Quick Shortcuts) ───────────────────── */}
      <div className="space-y-4 pt-6">
        <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
          <LineChart className="h-5 w-5 text-indigo-500" /> Operations Hub
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {/* Purchasing */}
          {can(AdminPermission.CAN_REVIEW_PURCHASE_ORDERS) && (
            <Card 
              className="group cursor-pointer transition-all hover:-translate-y-0.5 hover:border-blue-500/50 hover:shadow-md" 
              onClick={() => navigate("/admin/purchase-orders")}
            >
              <CardContent className="p-5 flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500 transition-colors group-hover:bg-blue-500 group-hover:text-white">
                  <ShoppingCart className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground flex items-center justify-between">
                    Purchasing
                    <ArrowRight className="h-4 w-4 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0 text-blue-500" />
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 truncate">POs, Deliveries, Suppliers</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px] bg-blue-500/10 text-blue-600 dark:text-blue-400">
                      {tier12.counts.pendingPO} Pending POs
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Requisition */}
          {can(AdminPermission.CAN_MANAGE_PAYROLL) && (
            <Card 
              className="group cursor-pointer transition-all hover:-translate-y-0.5 hover:border-emerald-500/50 hover:shadow-md" 
              onClick={() => navigate("/admin/cash-requests")}
            >
              <CardContent className="p-5 flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500 transition-colors group-hover:bg-emerald-500 group-hover:text-white">
                  <Wallet className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground flex items-center justify-between">
                    Requisition
                    <ArrowRight className="h-4 w-4 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0 text-emerald-500" />
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 truncate">Cash Disbursements</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      Manage Requests
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* HR */}
          {can(AdminPermission.CAN_MANAGE_EMPLOYEES) && (
            <Card 
              className="group cursor-pointer transition-all hover:-translate-y-0.5 hover:border-purple-500/50 hover:shadow-md" 
              onClick={() => navigate("/admin/employees")}
            >
              <CardContent className="p-5 flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-500/10 text-purple-500 transition-colors group-hover:bg-purple-500 group-hover:text-white">
                  <Users className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground flex items-center justify-between">
                    Human Resources
                    <ArrowRight className="h-4 w-4 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0 text-purple-500" />
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 truncate">Employees & Payroll</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px] bg-purple-500/10 text-purple-600 dark:text-purple-400">
                      {tier12.counts.unverifiedEmployees} Unverified
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Scheduling */}
          {can(AdminPermission.CAN_MANAGE_CASES) && (
            <Card 
              className="group cursor-pointer transition-all hover:-translate-y-0.5 hover:border-amber-500/50 hover:shadow-md" 
              onClick={() => navigate("/admin/wake-schedule")}
            >
              <CardContent className="p-5 flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500 transition-colors group-hover:bg-amber-500 group-hover:text-white">
                  <CalendarDays className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground flex items-center justify-between">
                    Scheduling
                    <ArrowRight className="h-4 w-4 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0 text-amber-500" />
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 truncate">Wakes & Transport</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400">
                      Live Board
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Manufacturing */}
          {can(AdminPermission.CAN_MANAGE_MANUFACTURING) && (
            <Card 
              className="group cursor-pointer transition-all hover:-translate-y-0.5 hover:border-indigo-500/50 hover:shadow-md" 
              onClick={() => navigate("/admin/caskets")}
            >
              <CardContent className="p-5 flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500 transition-colors group-hover:bg-indigo-500 group-hover:text-white">
                  <Factory className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground flex items-center justify-between">
                    Manufacturing
                    <ArrowRight className="h-4 w-4 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0 text-indigo-500" />
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 truncate">Casket Production</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px] bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                      Pipeline
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Clients */}
          {can(AdminPermission.CAN_MANAGE_CLIENTS) && (
            <Card 
              className="group cursor-pointer transition-all hover:-translate-y-0.5 hover:border-rose-500/50 hover:shadow-md" 
              onClick={() => navigate("/admin/clients")}
            >
              <CardContent className="p-5 flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-500 transition-colors group-hover:bg-rose-500 group-hover:text-white">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground flex items-center justify-between">
                    Clients & Cases
                    <ArrowRight className="h-4 w-4 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0 text-rose-500" />
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 truncate">Client Plans & Cases</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px] bg-rose-500/10 text-rose-600 dark:text-rose-400">
                      Directory
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}