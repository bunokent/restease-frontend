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
import { format, parseISO } from "date-fns"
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
  ClipboardList, 
  Truck, 
  AlertTriangle, 
  ArrowRight,
  RotateCcw,
  PackageSearch,
  Megaphone,
  Pin,
  Gift,
  RefreshCw,
  CalendarDays
} from "lucide-react"
import { cn } from "@/lib/utils"

// ── STATIC SERVICES ──
import { fetchAllPO, fetchPendingPOCount, fetchPendingDeliveriesReturnCount, fetchPendingPurchaseRequest } from "@/services/purchasing.service"
import { fetchItemsLowStockCount } from "@/services/inventory.service"
import { getActiveAnnouncements } from "@/services/announcement.service"
import { suppliersLoader } from "@/pages/roles/pc/supplier/Index"

// ── SAFE DATA EXTRACTION HELPERS ──
const extractNumber = (res: any): number => {
  if (!res) return 0;
  if (typeof res === "number") return res;

  const body = res.data !== undefined ? res.data : res;
  if (typeof body === "number") return body;
  if (typeof body?.data === "number") return body.data;
  if (typeof body?.data?.data === "number") return body.data.data;
  if (typeof body?.total === "number") return body.total;
  if (typeof body?.data?.total === "number") return body.data.total;
  if (Array.isArray(body)) return body.length;
  if (Array.isArray(body?.data)) return body.data.length;
  if (Array.isArray(body?.data?.data)) return body.data.data.length;
  
  return 0;
}

const extractList = (res: any): any[] => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  
  let current = res;
  for (let i = 0; i < 5; i++) {
    if (!current) break;
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    if (Array.isArray(current.suppliers)) return current.suppliers;
    if (Array.isArray(current.requests)) return current.requests;
    current = current.data;
  }
  return [];
}

const TYPE_ICONS = {
  general: Megaphone,
  special_offer: Gift,
  update: RefreshCw,
  event: CalendarDays,
} as const

const TYPE_THEMES = {
  general: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  special_offer: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  update: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
  event: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
} as const

const AVATAR_THEMES = [
  { bg: "bg-amber-500/15 text-amber-600 dark:text-amber-400", border: "border-l-amber-500" },
  { bg: "bg-orange-500/15 text-orange-600 dark:text-orange-400", border: "border-l-orange-500" },
  { bg: "bg-yellow-500/15 text-yellow-600 dark:text-yellow-400", border: "border-l-yellow-500" },
  { bg: "bg-rose-500/15 text-rose-600 dark:text-rose-400", border: "border-l-rose-500" },
]

export default function PcDashboard() {
  const navigate = useNavigate()
  
  const [isLoading, setIsLoading] = useState({
    stats: true,
    suppliers: true,
    pos: true,
    announcements: true
  })

  const [stats, setStats] = useState({
    pendingPRs: 0,
    pendingPOs: 0,
    lowStockItems: 0,
    pendingReturns: 0,
  })
  const [recentPOs, setRecentPOs] = useState<any[]>([])
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [announcements, setAnnouncements] = useState<any[]>([])
  const [chartData, setChartData] = useState<any[]>([])

  useEffect(() => {
    let isMounted = true;

    const updateStat = (key: keyof typeof stats, res: any) => {
      if (isMounted) {
        setStats((prev) => ({ ...prev, [key]: extractNumber(res) }));
      }
    };

    // 1. Fast counters
    fetchPendingPOCount().then((res) => updateStat("pendingPOs", res)).catch(console.error);
    fetchItemsLowStockCount().then((res) => updateStat("lowStockItems", res)).catch(console.error);
    fetchPendingDeliveriesReturnCount().then((res) => updateStat("pendingReturns", res)).catch(console.error);
    
    fetchPendingPurchaseRequest().then((res) => updateStat("pendingPRs", res)).catch(console.error).finally(() => {
        if (isMounted) setIsLoading(prev => ({...prev, stats: false}))
    });

    // 2. Suppliers
    // FIXED: Pass the full LoaderFunctionArgs object to satisfy TypeScript
    const mockReq = new Request("http://localhost");
    suppliersLoader({ 
      request: mockReq, 
      url: new URL(mockReq.url), 
      pattern: "/", 
      params: {}, 
      context: undefined 
    })
      .then((res) => {
        if (!isMounted) return;
        setSuppliers(extractList(res).slice(0, 4));
      })
      .catch(console.error)
      .finally(() => {
        if (isMounted) setIsLoading(prev => ({...prev, suppliers: false}))
      });

    // 3. Purchase Orders
    fetchAllPO({ status: "all", page: "1", search: "" })
      .then((res) => {
        if (!isMounted) return;
        const list = extractList(res);
        setRecentPOs(list.slice(0, 5));
        
        const chart = [...list]
          .reverse()
          .slice(-6)
          .map((po: any, index: number) => ({
            name: `PO ${index + 1}`, // Cleaned up X-Axis label
            total: Number(po.total) || 0
          }));
        setChartData(chart);
      })
      .catch(console.error)
      .finally(() => {
        if (isMounted) setIsLoading(prev => ({...prev, pos: false}))
      });

    // 4. Announcements
    getActiveAnnouncements()
      .then((res) => {
        if (!isMounted) return;
        const annArray = (res as any)?.announcements || (res as any)?.data?.announcements || (res as any)?.data?.data?.announcements || [];
        setAnnouncements(Array.isArray(annArray) ? annArray.slice(0, 3) : []);
      })
      .catch(console.error)
      .finally(() => {
        if (isMounted) setIsLoading(prev => ({...prev, announcements: false}))
      });

    return () => { isMounted = false; };
  }, []);

  const CustomAreaTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-border/50 bg-background p-3 shadow-xl">
          <p className="mb-1 text-sm font-semibold text-foreground">{label}</p>
          <p className="text-xs text-muted-foreground">
            Amount: <span className="font-bold text-amber-600 dark:text-amber-400">
              ₱{Number(payload[0].value).toLocaleString("en-PH", { minimumFractionDigits: 2 })}
            </span>
          </p>
        </div>
      )
    }
    return null
  }

  return (
    <div className="container mx-auto max-w-7xl p-6 space-y-6 pt-8">
      
      {/* 1. Hero Header */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-amber-500/10 via-background to-background p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-amber-500 opacity-20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-orange-500 opacity-10 blur-3xl" />
        
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Procurement Overview</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Welcome back. Here is the latest on your inventory and purchase orders.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button className="shadow-sm bg-amber-600 hover:bg-amber-700 text-white" onClick={() => navigate("/pc/purchase-orders")}>
              <ClipboardList className="mr-2 h-4 w-4" /> Create PO
            </Button>
            <Button variant="outline" className="bg-background/50 backdrop-blur border-amber-500/20 hover:bg-amber-500/10" onClick={() => navigate("/pc/deliveries")}>
              <Truck className="mr-2 h-4 w-4 text-amber-600" /> Log Delivery
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Pending Requests" value={String(stats.pendingPRs)} loading={isLoading.stats} icon={PackageSearch} iconColorClass="bg-amber-500/15 text-amber-600" onClick={() => navigate("/pc/purchase-requests")} />
        <StatCard label="Pending POs" value={String(stats.pendingPOs)} loading={isLoading.stats} icon={ClipboardList} iconColorClass="bg-orange-500/15 text-orange-600" valueClassName="text-orange-600" onClick={() => navigate("/pc/purchase-orders")} />
        <StatCard label="Low-Stock Items" value={String(stats.lowStockItems)} loading={isLoading.stats} icon={AlertTriangle} iconColorClass="bg-yellow-500/15 text-yellow-600" valueClassName="text-yellow-600" onClick={() => navigate("/pc/inventory/items")} />
        <StatCard label="Pending Returns" value={String(stats.pendingReturns)} loading={isLoading.stats} icon={RotateCcw} iconColorClass="bg-rose-500/15 text-rose-600" valueClassName="text-rose-600" onClick={() => navigate("/pc/deliveries")} />
      </div>

      {/* 3. Charts & Recent Suppliers Grid */}
      <div className="grid gap-6 lg:grid-cols-7">
        
        <Card className="lg:col-span-4 shadow-sm border-amber-500/20 bg-gradient-to-b from-amber-500/[0.02] to-transparent flex flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Purchase Order Trend</CardTitle>
            <CardDescription>Recent order amounts from suppliers</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 pt-4 outline-none min-h-[280px]">
            {isLoading.pos ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground animate-pulse">
                Loading chart data...
              </div>
            ) : chartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No purchase order data available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }} style={{ outline: 'none' }}>
                  <defs>
                    <linearGradient id="colorPO" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.5}/>
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} tickMargin={10} tick={{ fill: 'currentColor', fontWeight: 600 }} className="text-muted-foreground" />
                  <YAxis width={60} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => value === 0 ? '0' : `₱${(value / 1000).toFixed(0)}k`} tick={{ fill: 'currentColor', fontWeight: 600 }} className="text-muted-foreground" />
                  <RechartsTooltip content={<CustomAreaTooltip />} cursor={{ stroke: '#f59e0b', strokeWidth: 1, strokeDasharray: '4 4' }} />
                  <Area type="monotone" dataKey="total" stroke="#f59e0b" strokeWidth={3} fillOpacity={1} fill="url(#colorPO)" activeDot={{ r: 6, fill: "#f59e0b", stroke: "#fff", strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 shadow-sm flex flex-col bg-gradient-to-b from-amber-500/[0.02] to-transparent">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-amber-500" /> Active Suppliers
              </CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="text-xs hover:bg-amber-500/10 hover:text-amber-600" onClick={() => navigate("/pc/suppliers")}>
              View All <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="flex-1 space-y-2">
            {isLoading.suppliers ? (
               [1, 2, 3, 4].map((i) => (
                 <div key={i} className="flex items-center gap-3 rounded-lg border p-3 h-[66px] animate-pulse bg-muted/20" />
               ))
            ) : suppliers.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No suppliers found.</p>
            ) : (
              suppliers.map((supplier: any, index: number) => {
                const initials = `${supplier.name?.[0] || ''}`.toUpperCase()
                const theme = AVATAR_THEMES[index % AVATAR_THEMES.length]
                return (
                  <div 
                    key={supplier.id || index} 
                    className={cn("flex items-center gap-3 rounded-lg border border-l-4 p-3 transition-all hover:bg-muted/40 cursor-pointer group", theme.border)}
                    onClick={() => navigate("/pc/suppliers")}
                  >
                    <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold text-sm shadow-sm ring-2 ring-background", theme.bg)}>
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                        {supplier.name || "Unknown"}
                      </h4>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {supplier.contact_person || "Supplier"}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[10px] capitalize shrink-0 text-emerald-600 border-emerald-600/30 bg-emerald-500/10">
                      {supplier.status || "Active"}
                    </Badge>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* 4. Bottom Grid */}
      <div className="grid gap-6 lg:grid-cols-7">
        
        <Card className="lg:col-span-3 shadow-sm flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-amber-500" /> Announcements
              </CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="text-xs hover:bg-amber-500/10 hover:text-amber-600" onClick={() => navigate("/pc/announcements")}>
              View All <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="flex-1 space-y-3">
            {isLoading.announcements ? (
               <div className="text-sm text-muted-foreground text-center py-4 animate-pulse">Loading...</div>
            ) : announcements.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No active announcements.</p>
            ) : (
              announcements.map((announcement: any, index: number) => {
                const Icon = TYPE_ICONS[announcement.type as keyof typeof TYPE_ICONS] ?? Megaphone
                const theme = TYPE_THEMES[announcement.type as keyof typeof TYPE_THEMES] ?? TYPE_THEMES.general

                return (
                  <div 
                    key={announcement.id || index} 
                    className={cn(
                      "flex items-start gap-3 rounded-lg border p-3 transition-all hover:shadow-sm hover:-translate-y-0.5 cursor-pointer group",
                      announcement.type === 'general' ? "bg-gradient-to-r from-amber-500/5 to-transparent hover:border-amber-500/30" :
                      announcement.type === 'update' ? "bg-gradient-to-r from-orange-500/5 to-transparent hover:border-orange-500/30" :
                      announcement.type === 'event' ? "bg-gradient-to-r from-emerald-500/5 to-transparent hover:border-emerald-500/30" :
                      "bg-gradient-to-r from-purple-500/5 to-transparent hover:border-purple-500/30"
                    )}
                    onClick={() => navigate("/pc/announcements")}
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
                        {announcement.publish_date ? format(parseISO(announcement.publish_date), "MMM d, yyyy") : "Recent"}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 shadow-sm flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-amber-500" /> Recent Purchase Orders
              </CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="text-xs hover:bg-amber-500/10 hover:text-amber-600" onClick={() => navigate("/pc/purchase-orders")}>
              View All <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="flex-1">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-8 text-xs">PO Number</TableHead>
                  <TableHead className="h-8 text-xs">Supplier</TableHead>
                  <TableHead className="h-8 text-xs text-right">Amount</TableHead>
                  <TableHead className="h-8 text-xs text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading.pos ? (
                   [1, 2, 3, 4].map((i) => (
                     <TableRow key={i}>
                       <TableCell colSpan={4} className="py-3 h-12">
                          <div className="w-full h-4 animate-pulse bg-muted/40 rounded" />
                       </TableCell>
                     </TableRow>
                   ))
                ) : recentPOs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">
                      No recent purchase orders.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentPOs.map((po: any, index: number) => (
                    <TableRow key={po.id || index} className="cursor-pointer hover:bg-amber-500/5 transition-colors" onClick={() => navigate(`/pc/purchase-orders`)}>
                      <TableCell className="py-3 text-sm font-medium font-mono text-amber-600 dark:text-amber-400">
                        {po.po_number || "N/A"}
                      </TableCell>
                      <TableCell className="py-3 text-sm">
                        {po.supplier?.name || "Unknown"}
                      </TableCell>
                      <TableCell className="py-3 text-right text-sm font-semibold tabular-nums text-foreground/90">
                        ₱{Number(po.total || 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="py-3 text-right">
                        <Badge variant="outline" className={cn("text-[10px] capitalize", 
                          po.status === "completed" ? "text-amber-600 border-amber-600/30 bg-amber-500/10" : 
                          po.status === "approved" ? "text-emerald-600 border-emerald-600/30 bg-emerald-500/10" : 
                          "text-orange-600 border-orange-600/30 bg-orange-500/10"
                        )}>
                          {po.status || "Pending"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

      </div>
    </div>
  )
}

function StatCard({ label, value, icon: Icon, iconColorClass, valueClassName, onClick, loading }: { label: string; value: string; icon: ComponentType<{ className?: string }>; iconColorClass?: string; valueClassName?: string; onClick?: () => void; loading?: boolean }) {
  return (
    <Card className={cn("transition-all hover:shadow-md cursor-pointer hover:-translate-y-0.5 hover:border-primary/30 relative overflow-hidden group", valueClassName)} onClick={onClick}>
      <div className={cn("absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-500 bg-gradient-to-br", iconColorClass?.split(' ')[0])} />
      
      <CardContent className="flex items-center gap-4 p-5 relative z-10">
        <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-110 shadow-sm", iconColorClass)}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex flex-col min-w-0">
          {loading ? (
             <div className="h-7 w-12 animate-pulse bg-muted rounded my-0.5" />
          ) : (
             <p className={cn("text-2xl font-bold leading-none tracking-tight", valueClassName)}>{value}</p>
          )}
          <p className="mt-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}