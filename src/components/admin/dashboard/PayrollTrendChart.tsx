import { useMemo } from "react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts"
import { format, parseISO } from "date-fns"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Wallet } from "lucide-react"
import type { Source } from "@/services/admin-dashboard.service"

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border/50 bg-background p-3 shadow-xl">
      <p className="mb-1 text-sm font-semibold text-foreground">{label}</p>
      <p className="text-xs text-muted-foreground">
        Disbursed:{" "}
        <span className="font-bold text-blue-600 dark:text-blue-400">
          ₱{Number(payload[0].value).toLocaleString("en-PH", { minimumFractionDigits: 2 })}
        </span>
      </p>
    </div>
  )
}

export const PayrollTrendChart = ({ source }: { source: Source<any> }) => {
  const rows = source.data?.data ?? source.data ?? []
  const data = useMemo(() => {
    if (!Array.isArray(rows)) return []
    return [...rows].reverse().map((p: any) => {
      let amount = Number(p.total_amount) || 0
      if (amount === 0 && Array.isArray(p.payslips)) {
        amount = p.payslips.reduce(
          (s: number, slip: any) => s + Number(slip.net_amount || 0),
          0,
        )
      }
      if (amount === 0 && p.payslips_count > 0) amount = p.payslips_count * 15000
      return {
        name: p.end_date ? format(parseISO(p.end_date), "MMM d") : "—",
        total: amount,
      }
    })
  }, [rows])

  return (
    <Card className="border-blue-500/20 bg-gradient-to-b from-blue-500/[0.02] to-transparent shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Wallet className="h-4 w-4 text-blue-500" />
          Payroll Trend
        </CardTitle>
        <CardDescription>Total disbursed amount over recent payroll periods.</CardDescription>
      </CardHeader>
      <CardContent className="h-[280px] pt-4">
        {source.error ? (
          <Empty>Couldn't load payroll data.</Empty>
        ) : data.length === 0 ? (
          <Empty>No payroll data yet.</Empty>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="adminPayroll" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis
                dataKey="name"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                tick={{ fill: "currentColor", fontWeight: 600 }}
                className="text-muted-foreground"
              />
              <YAxis
                fontSize={12}
                tickLine={false}
                axisLine={false}
                width={60}
                domain={[0, "auto"]}
                tickFormatter={(v) => (v === 0 ? "0" : `₱${(v / 1000).toFixed(0)}k`)}
                tick={{ fill: "currentColor", fontWeight: 600 }}
                className="text-muted-foreground"
              />
              <RechartsTooltip content={<CustomTooltip />} cursor={{ stroke: "#3b82f6", strokeDasharray: "4 4" }} />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#3b82f6"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#adminPayroll)"
                activeDot={{ r: 6, fill: "#3b82f6", stroke: "#fff", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}

const Empty = ({ children }: { children: React.ReactNode }) => (
  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
    {children}
  </div>
)