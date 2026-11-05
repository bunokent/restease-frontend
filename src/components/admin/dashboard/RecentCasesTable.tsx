import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ArrowRight, ShieldCheck } from "lucide-react"
import { cn } from "@/lib/utils"
import { readList, type Source } from "@/services/admin-dashboard.service"

const cls = (s?: string) =>
  s === "completed"
    ? "text-blue-600 border-blue-600/30 bg-blue-500/10"
    : s === "ongoing"
      ? "text-emerald-600 border-emerald-600/30 bg-emerald-500/10"
      : "text-amber-600 border-amber-600/30 bg-amber-500/10"

export const RecentCasesTable = ({
  source,
  onViewAll,
  onOpen,
}: {
  source: Source<any>
  onViewAll: () => void
  onOpen: (id: string) => void
}) => {
  const cases = readList(source).slice(0, 5)
  return (
    <Card className="flex h-full flex-col shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="h-4 w-4 text-blue-500" /> Recent Cases
        </CardTitle>
        <Button size="sm" variant="ghost" className="text-xs hover:bg-blue-500/10 hover:text-blue-600" onClick={onViewAll}>
          View All <ArrowRight className="ml-1 h-3 w-3" />
        </Button>
      </CardHeader>
      <CardContent className="flex-1">
        {source.error ? (
          <p className="py-4 text-center text-sm text-muted-foreground">Couldn't load cases.</p>
        ) : cases.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">No cases yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-8 text-xs">Case No.</TableHead>
                <TableHead className="h-8 text-xs">Deceased</TableHead>
                <TableHead className="h-8 text-right text-xs">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cases.map((c: any) => (
                <TableRow
                  key={c.id}
                  className="cursor-pointer transition-colors hover:bg-blue-500/5"
                  onClick={() => onOpen(c.id)}
                >
                  <TableCell className="py-3 font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
                    {c.case_number}
                  </TableCell>
                  <TableCell className="py-3 text-sm font-medium">
                    {c.deceased_profile?.f_name} {c.deceased_profile?.l_name}
                  </TableCell>
                  <TableCell className="py-3 text-right">
                    <Badge variant="outline" className={cn("text-[10px] capitalize", cls(c.status))}>
                      {c.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}