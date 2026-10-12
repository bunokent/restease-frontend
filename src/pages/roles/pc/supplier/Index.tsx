import { fetchSuppliers } from "@/services/purchasing.service.ts"
import {
  useLoaderData,
  useNavigate,
  useRevalidator,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"
import type { SupplierPagination } from "@/types/purchasing.type.ts"
import SupplierTable from "@/components/purchasing/suppliers/SupplierTable.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Badge } from "@/components/ui/badge.tsx"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useState } from "react"
import SupplierCreateDialog from "@/components/purchasing/suppliers/SupplierCreateDialog.tsx"
import SupplierUpdateDialog from "@/components/purchasing/suppliers/SupplierUpdateDialog.tsx"
import SupplierDetailsDialog from "@/components/purchasing/suppliers/SupplierDetailsDialog.tsx"
import type { Supplier } from "@/types/purchasing.type.ts"
import {
  Building2,
  CheckCircle2,
  XCircle,
  Package,
  Plus,
} from "lucide-react"
import { cn } from "@/lib/utils"

const tabs = ["all", "active", "inactive"]

// eslint-disable-next-line react-refresh/only-export-components
export const suppliersLoader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const url = new URL(request.url)
    const search = url.searchParams.get("search") ?? ""
    const status = url.searchParams.get("status") ?? "all"
    const page = url.searchParams.get("page") ?? "1"

    const response = await fetchSuppliers({ search, status, page })

    return response.data as SupplierPagination
  } catch (error) {
    console.error(error)
    return null
  }
}

const Index = () => {
  const data = useLoaderData<SupplierPagination | null>()
  const navigate = useNavigate()
  const revalidator = useRevalidator()
  const [searchParams] = useSearchParams()

  const activeStatus = searchParams.get("status") ?? "all"
  const supplierSearchParam = searchParams.get("search") ?? ""

  const [openCreate, setOpenCreate] = useState<boolean>(false)
  const [openUpdate, setOpenUpdate] = useState<boolean>(false)
  const [openView, setOpenView] = useState<boolean>(false)
  const [currentSupplier, setCurrentSupplier] = useState<Supplier | null>(null)

  const refresh = () => revalidator.revalidate()

  const handleTabChange = (status: string) => {
    if (status === activeStatus) return

    const params = new URLSearchParams(searchParams)
    params.set("status", status)
    params.delete("page")
    // Reset search when switching tabs so the user sees the full list per status
    params.delete("search")
    navigate(`?${params.toString()}`)
  }

  const handleSearch = (term: string) => {
    const params = new URLSearchParams(searchParams)

    if (term) {
      params.set("search", term)
    } else {
      params.delete("search")
    }

    // Reset to page 1 on every new search
    params.delete("page")

    navigate(`?${params.toString()}`, { replace: true })
  }

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams)
    params.set("page", String(page))
    navigate(`?${params.toString()}`)
  }

  const total = data?.stats?.total ?? 0
  const active = data?.stats?.active ?? 0
  const inactive = data?.stats?.inactive ?? 0
  const totalItems = data?.stats?.total_items ?? 0
  const hasInactive = inactive > 0

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* ─── Hero header ─── */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
            hasInactive ? "bg-destructive" : "bg-primary"
          )}
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="gap-1.5 rounded-full text-xs font-medium"
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    hasInactive ? "bg-destructive" : "bg-primary"
                  )}
                />
                Purchasing
              </Badge>

              {hasInactive && (
                <Badge
                  variant="destructive"
                  className="gap-1.5 rounded-full text-xs font-medium"
                >
                  <XCircle className="h-3 w-3" />
                  {inactive} inactive
                </Badge>
              )}
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Manage Vendors
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <Building2 className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Suppliers
              </h1>
            </div>

            <p className="max-w-xl text-sm text-muted-foreground">
              Browse and manage supplier records, review their contact details,
              and maintain the item catalog each vendor provides.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              size="lg"
              className="cursor-pointer shadow-sm"
              onClick={() => setOpenCreate(true)}
            >
              <Plus className="mr-1 h-4 w-4" />
              Add Supplier
            </Button>
          </div>
        </div>

        {/* Stat strip */}
        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat
            label="Total Suppliers"
            value={String(total)}
            icon={Building2}
            valueClassName="text-foreground"
          />
          <Stat
            label="Active"
            value={String(active)}
            icon={CheckCircle2}
            valueClassName="text-green-600 dark:text-green-500"
            dot="bg-green-500"
          />
          <Stat
            label="Inactive"
            value={String(inactive)}
            icon={XCircle}
            valueClassName="text-red-600 dark:text-red-500"
            dot="bg-red-500"
          />
          <Stat
            label="Linked Items"
            value={String(totalItems)}
            icon={Package}
            valueClassName="text-primary"
            dot="bg-primary"
          />
        </div>
      </div>

      <Tabs
        value={activeStatus}
        onValueChange={handleTabChange}
        className="mb-4 w-full"
      >
        <TabsList className="h-auto gap-1">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className="flex items-center gap-2 px-5 py-2.5 capitalize"
            >
              {tab}
              {tab === activeStatus && (
                <span
                  aria-hidden
                  className="h-2 w-2 rounded-full bg-blue-500"
                />
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <SupplierTable
        suppliers={data}
        initialSearch={supplierSearchParam}
        onSearch={handleSearch}
        onPageChange={handlePageChange}
        onRefresh={refresh}
        setOpenUpdate={setOpenUpdate}
        setOpenView={setOpenView}
        setCurrentSupplier={setCurrentSupplier}
      />

      <SupplierCreateDialog
        open={openCreate}
        setOpen={setOpenCreate}
        onSuccess={refresh}
      />

      <SupplierUpdateDialog
        open={openUpdate}
        setOpen={setOpenUpdate}
        onSuccess={refresh}
        supplier={currentSupplier}
      />

      <SupplierDetailsDialog
        open={openView}
        setOpen={setOpenView}
        supplier={currentSupplier}
      />
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
  valueClassName,
  dot,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  valueClassName?: string
  dot?: string
}) {
  return (
    <div className="bg-background p-4">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <div className="flex items-baseline gap-2">
        {dot && (
          <span
            className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dot)}
            aria-hidden
          />
        )}
        <p
          className={cn(
            "truncate font-mono text-lg font-semibold tabular-nums",
            valueClassName
          )}
        >
          {value}
        </p>
      </div>
    </div>
  )
}

export default Index
