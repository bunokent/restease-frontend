import { Archive, ReceiptText, ShieldAlert, UserCheck } from "lucide-react"
import { StatCard } from "./StatCard"
import { readStats, type AdminTier12 } from "@/services/admin-dashboard.service"

interface Props {
  data: AdminTier12
  navigate: (path: string) => void
}

export const PrimaryCards = ({ data, navigate }: Props) => {
  const caseStats = readStats(data.cases)
  const activeCases = (caseStats.ongoing ?? 0) + (caseStats.pending ?? 0)

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Active Cases"
        value={data.cases.error ? "—" : String(activeCases)}
        icon={Archive}
        iconColorClass="bg-emerald-500/15 text-emerald-600"
        valueClassName="text-emerald-600"
        loading={data.cases.loading}
        error={data.cases.error}
        onClick={() => navigate("/admin/cases")}
      />
      <StatCard
        label="Pending POs"
        value={String(data.counts.pendingPO)}
        icon={ReceiptText}
        iconColorClass="bg-amber-500/15 text-amber-600"
        valueClassName="text-amber-600"
        onClick={() => navigate("/admin/purchase-orders")}
      />
      <StatCard
        label="Unverified Employees"
        value={String(data.counts.unverifiedEmployees)}
        icon={UserCheck}
        iconColorClass="bg-indigo-500/15 text-indigo-600"
        valueClassName="text-indigo-600"
        onClick={() => navigate("/admin/employees")}
      />
      <StatCard
        label="Out-of-Stock Caskets"
        value={String(data.casketStats.out)}
        icon={ShieldAlert}
        iconColorClass="bg-rose-500/15 text-rose-600"
        valueClassName="text-rose-600"
        onClick={() => navigate("/admin/inventory/caskets")}
      />
    </div>
  )
}