import { Pie, PieChart, ResponsiveContainer, Tooltip as RechartsTooltip, Cell } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { type ComponentType } from "react"
import { cn } from "@/lib/utils"

interface Props {
  title: string
  description: string
  icon: ComponentType<{ className?: string }>
  iconClassName: string
  healthy: number
  low: number
  out: number
  restockable?: number
  loading?: boolean
  error?: boolean
  onClick?: () => void
}

const C = { healthy: "#10b981", low: "#f59e0b", out: "#ef4444" }

export const StockDonut = ({
  title,
  description,
  icon: Icon,
  iconClassName,
  healthy,
  low,
  out,
  restockable,
  loading,
  error,
  onClick,
}: Props) => {
  const total = healthy + low + out
  const data = [
    { name: "Healthy", value: healthy, color: C.healthy },
    { name: "Low", value: low, color: C.low },
    { name: "Out", value: out, color: C.out },
  ].filter((r) => r.value > 0)

  return (
    <Card
      className={cn("shadow-sm", onClick && "cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md")}
      onClick={onClick}
    >
      <CardHeader className="pb-0">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Icon className={cn("h-4 w-4", iconClassName)} />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center gap-4">
        <div className="h-[140px] w-[140px] shrink-0">
          {loading ? (
            <Muted>Loading…</Muted>
          ) : error ? (
            <Muted>Couldn't load</Muted>
          ) : total === 0 ? (
            <Muted>No stock yet</Muted>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={38}
                  outerRadius={60}
                  paddingAngle={2}
                  strokeWidth={0}
                >
                  {data.map((e) => (
                    <Cell key={e.name} fill={e.color} />
                  ))}
                </Pie>
                <RechartsTooltip
                  contentStyle={{
                    borderRadius: 8,
                    fontSize: 12,
                    border: "1px solid hsl(var(--border))",
                    background: "hsl(var(--background))",
                    color: "hsl(var(--foreground))",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="space-y-2 text-sm">
          <Row color={C.healthy} label="Healthy" value={healthy} />
          <Row color={C.low} label="Low" value={low} />
          <Row color={C.out} label="Out" value={out} />
          {typeof restockable === "number" && (
            <p className="pt-1 text-xs text-muted-foreground">
              Restockable: <span className="font-semibold text-foreground">{restockable}</span>
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

const Muted = ({ children }: { children: React.ReactNode }) => (
  <div className="flex h-full items-center justify-center text-center text-xs text-muted-foreground">
    {children}
  </div>
)

const Row = ({ color, label, value }: { color: string; label: string; value: number }) => (
  <div className="flex items-center gap-2">
    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
    <span className="w-16 text-muted-foreground">{label}</span>
    <span className="font-semibold tabular-nums">{value}</span>
  </div>
)