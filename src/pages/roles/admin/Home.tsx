import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { AdminPermission } from "@/constants/Permissions"
import {
  loadTier12,
  loadPurchasing,
  loadRequisition,
  loadHris,
  loadManufacturing,
  loadScheduling,
  loadClientsCases,
  type AdminTier12,
} from "@/services/admin-dashboard.service"

import { Hero, type HeroAction } from "@/components/admin/dashboard/Hero"
import { AttentionStrip, type AttentionItem } from "@/components/admin/dashboard/AttentionStrip"
import { PrimaryCards } from "@/components/admin/dashboard/PrimaryCards"
import { PayrollTrendChart } from "@/components/admin/dashboard/PayrollTrendChart"
import { RecentCasesTable } from "@/components/admin/dashboard/RecentCasesTable"
import { StockDonut } from "@/components/admin/dashboard/StockDonut"
import { CollapsibleSection } from "@/components/admin/dashboard/CollapsibleSection"

import { Boxes, ReceiptText, UserCheck, Users, Warehouse } from "lucide-react"

export default function AdminHome() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const userPermissions = user?.permissions?.map((p) => p.name) || []

  const can = (permission: string | null) => {
    if (!permission) return true
    return userPermissions.includes(permission)
  }

  const [tier12, setTier12] = useState<AdminTier12 | null>(null)
  
  const [purchasing, setPurchasing] = useState<any>(null)
  const [requisition, setRequisition] = useState<any>(null)
  const [hris, setHris] = useState<any>(null)
  const [manufacturing, setManufacturing] = useState<any>(null)
  const [scheduling, setScheduling] = useState<any>(null)
  const [clientsCases, setClientsCases] = useState<any>(null)

  useEffect(() => {
    let mounted = true
    loadTier12().then((data) => {
      if (mounted) setTier12(data)
    })
    return () => { mounted = false }
  }, [])

  if (!tier12) {
    return <div className="p-10 text-center text-muted-foreground animate-pulse">Loading dashboard...</div>
  }

  const heroActions: HeroAction[] = []
  if (can(AdminPermission.CAN_MANAGE_CLIENTS)) {
    heroActions.push({ label: "New Client", icon: Users, onClick: () => navigate("/admin/clients"), variant: "default" })
  }
  if (can(AdminPermission.CAN_REVIEW_PURCHASE_ORDERS)) {
    heroActions.push({ label: "Review POs", icon: ReceiptText, onClick: () => navigate("/admin/purchase-orders"), variant: "outline" })
  }

  const attentionItems: AttentionItem[] = [
    {
      key: "po",
      label: "Pending POs",
      count: tier12.counts.pendingPO,
      icon: ReceiptText,
      severity: "warning",
      onClick: () => navigate("/admin/purchase-orders"),
    },
    {
      key: "unverified",
      label: "Unverified Employees",
      count: tier12.counts.unverifiedEmployees,
      icon: UserCheck,
      severity: "info",
      onClick: () => navigate("/admin/employees"),
    },
    {
      key: "lowstock",
      label: "Low-Stock Items",
      count: tier12.counts.lowStockItems,
      icon: Warehouse,
      severity: "warning",
      onClick: () => navigate("/admin/inventory/items"),
    },
    {
      key: "outofstock",
      label: "Out-of-Stock Caskets",
      count: tier12.casketStats.out,
      icon: Boxes,
      severity: "danger",
      onClick: () => navigate("/admin/inventory/caskets"),
    },
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6 pb-20">
      <Hero actions={heroActions} />

      <AttentionStrip items={attentionItems} />

      {/* We pass the new casketStats to PrimaryCards */}
      <PrimaryCards data={tier12} navigate={navigate} />

      <div className="grid gap-6 lg:grid-cols-7">
        <div className="lg:col-span-4">
          <PayrollTrendChart source={tier12.payrollPeriods} />
        </div>
        <div className="lg:col-span-3">
          <RecentCasesTable
            source={tier12.cases}
            onViewAll={() => navigate("/admin/cases")}
            onOpen={(id) => navigate(`/admin/cases/${id}`)}
          />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <StockDonut
          title="Item Inventory"
          description="Low and out-of-stock items."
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
          description="Low and out-of-stock caskets."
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

      <div className="space-y-4 pt-4">
        <h2 className="text-lg font-semibold tracking-tight">All Operations</h2>

        {can(AdminPermission.CAN_REVIEW_PURCHASE_ORDERS) && (
          <CollapsibleSection
            title="Purchasing"
            summary="Purchase Orders, Deliveries, and Suppliers."
            badge={tier12.counts.pendingPO > 0 ? `${tier12.counts.pendingPO} Pending` : undefined}
            onFirstOpen={async () => setPurchasing(await loadPurchasing())}
          >
            <div className="text-sm text-muted-foreground">
              {purchasing ? "Purchasing data loaded." : "Loading..."}
            </div>
          </CollapsibleSection>
        )}

        {can(AdminPermission.CAN_MANAGE_PAYROLL) && (
          <CollapsibleSection
            title="Requisition & Cash"
            summary="Disbursements, Advances, Reimbursements."
            onFirstOpen={async () => setRequisition(await loadRequisition())}
          >
            <div className="text-sm text-muted-foreground">
              {requisition ? "Requisition data loaded." : "Loading..."}
            </div>
          </CollapsibleSection>
        )}

        {can(AdminPermission.CAN_MANAGE_EMPLOYEES) && (
          <CollapsibleSection
            title="Human Resources"
            summary="Employee directory and payroll periods."
            onFirstOpen={async () => setHris(await loadHris())}
          >
            <div className="text-sm text-muted-foreground">
              {hris ? "HRIS data loaded." : "Loading..."}
            </div>
          </CollapsibleSection>
        )}

        {can(AdminPermission.CAN_MANAGE_CASES) && (
          <CollapsibleSection
            title="Scheduling & Transport"
            summary="Wakes, vehicles, and body retrievals."
            onFirstOpen={async () => setScheduling(await loadScheduling())}
          >
            <div className="text-sm text-muted-foreground">
              {scheduling ? "Scheduling data loaded." : "Loading..."}
            </div>
          </CollapsibleSection>
        )}

        {can(AdminPermission.CAN_MANAGE_MANUFACTURING) && (
          <CollapsibleSection
            title="Manufacturing"
            summary="Casket production pipeline and job orders."
            onFirstOpen={async () => setManufacturing(await loadManufacturing())}
          >
            <div className="text-sm text-muted-foreground">
              {manufacturing ? "Manufacturing data loaded." : "Loading..."}
            </div>
          </CollapsibleSection>
        )}

        {can(AdminPermission.CAN_MANAGE_CLIENTS) && (
          <CollapsibleSection
            title="Clients & Cases"
            summary="Full breakdown of client plans and funeral cases."
            onFirstOpen={async () => setClientsCases(await loadClientsCases())}
          >
            <div className="text-sm text-muted-foreground">
              {clientsCases ? "Clients data loaded." : "Loading..."}
            </div>
          </CollapsibleSection>
        )}
      </div>
    </div>
  )
}