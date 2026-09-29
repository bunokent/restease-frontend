import { Button } from "@/components/ui/button.tsx"
import {
  Link,
  type LoaderFunctionArgs,
  useLoaderData,
  useSearchParams,
} from "react-router-dom"
import {
  Plus,
  User,
  PhoneIcon,
  Mail,
  MapPin,
  CalendarIcon,
  Package,
  Ruler,
  TrendingDown,
  TrendingUp,
} from "lucide-react"
import { fetchSupplierItem } from "@/services/purchasing.service.ts"
import type {
  Item,
  ItemDetail,
  SuplierItemPagination,
} from "@/types/purchasing.type.ts"
import { SupplierItemCardList } from "@/components/purchasing/suppliers/items/SupplierItemCardList.tsx"
import SupplierItemCreateForm from "@/components/purchasing/suppliers/items/SupplierItemCreateForm.tsx"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useState } from "react"

export interface ApiItems extends Item {
  item_details: ItemDetail[]
}

export interface SupplierItemsPageData {
  pagination: SuplierItemPagination | null
}

// eslint-disable-next-line react-refresh/only-export-components
export const supplierItemsLoader = async ({
  params,
  request,
}: LoaderFunctionArgs): Promise<SupplierItemsPageData> => {
  const id = params.id ?? ""
  const url = new URL(request.url)
  const page = url.searchParams.get("page") ?? "1"
  const search = url.searchParams.get("search") ?? ""

  try {
    const response = await fetchSupplierItem({ id, page, search })
    return { pagination: response.data as SuplierItemPagination }
  } catch (error) {
    console.error(error)
    return { pagination: null }
  }
}

function initials(name?: string): string {
  if (!name) return "—"
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
  }).format(value)
}

const Index = () => {
  const { pagination } = useLoaderData() as SupplierItemsPageData
  const [searchParams, setSearchParams] = useSearchParams()

  // Controlled dialog state
  const [createOpen, setCreateOpen] = useState(false)

  const supplier = pagination?.supplier
  const items = pagination?.data ?? []
  const search = searchParams.get("search") ?? ""

  const handlePageChange = (page: number) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set("page", String(page))
        return next
      },
      { preventScrollReset: true }
    )
  }

  const handleSearch = (term: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (term) next.set("search", term)
        else next.delete("search")
        next.set("page", "1")
        return next
      },
      { preventScrollReset: true }
    )
  }

  const totalItems = pagination?.total ?? 0
  const uniqueUnits = new Set(items.map((i) => i.item?.unit).filter(Boolean))
    .size

  const prices = items
    .map((i) => parseFloat(i.pivot?.price ?? "0"))
    .filter((n) => Number.isFinite(n))
  const lowestPrice = prices.length ? Math.min(...prices) : 0
  const highestPrice = prices.length ? Math.max(...prices) : 0

  return (
    <div className="space-y-6 px-5 py-5">
      {/* ── Header ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link to="../.." relative="path">
          <Button className="cursor-pointer">Return</Button>
        </Link>
      </div>

      {/* ── Supplier banner ── */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-blue-500 opacity-10 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          {/* Left: identity */}
          <div className="flex items-start gap-4">
            <Avatar className="h-14 w-14 shrink-0 ring-2 ring-background">
              <AvatarFallback className="bg-primary/10 text-base font-semibold text-primary">
                {initials(supplier?.name)}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-2">
              <p className="text-[10px] font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Supplier
              </p>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {supplier?.name || "Unknown Supplier"}
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                {supplier?.status && (
                  <Badge
                    variant={
                      supplier.status.toLowerCase() === "active"
                        ? "default"
                        : "secondary"
                    }
                    className="gap-1.5 rounded-full text-xs font-medium capitalize"
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full bg-current",
                        supplier.status.toLowerCase() === "active" &&
                          "animate-pulse"
                      )}
                    />
                    {supplier.status}
                  </Badge>
                )}
                {supplier?.since && (
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarIcon className="h-3 w-3" />
                    Supplier since {supplier.since}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Contact Person + Phone + Add Items */}
          {supplier && (
            <div className="flex w-full flex-col gap-2 lg:w-[320px]">
              {supplier.contact_person && (
                <ContactRow
                  icon={User}
                  label="Contact Person"
                  value={supplier.contact_person}
                />
              )}
              {supplier.contact_number && (
                <ContactRow
                  icon={PhoneIcon}
                  label="Phone"
                  value={supplier.contact_number}
                />
              )}

              <Button
                className="cursor-pointer gap-2"
                onClick={() => setCreateOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Add Items
              </Button>
            </div>
          )}
        </div>

        {/* Email + Address + Stats */}
        <div className="relative mt-6 overflow-hidden rounded-xl border bg-border">
          {supplier && (supplier.email || supplier.address) && (
            <div className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2">
              {supplier.email && (
                <ContactField
                  icon={Mail}
                  label="Email"
                  value={supplier.email}
                />
              )}
              {supplier.address && (
                <ContactField
                  icon={MapPin}
                  label="Address"
                  value={supplier.address}
                />
              )}
            </div>
          )}

          {totalItems > 0 && (
            <div className="grid grid-cols-2 gap-px border-t bg-border lg:grid-cols-4">
              <Stat
                label="Total Items"
                value={String(totalItems)}
                icon={Package}
              />
              <Stat label="Units" value={String(uniqueUnits)} icon={Ruler} />
              <Stat
                label="Lowest Price"
                value={formatCurrency(lowestPrice)}
                icon={TrendingDown}
              />
              <Stat
                label="Highest Price"
                value={formatCurrency(highestPrice)}
                icon={TrendingUp}
                accent
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Items ── */}
      {pagination && (
        <SupplierItemCardList
          pagination={pagination}
          onPageChange={handlePageChange}
          onSearch={handleSearch}
          initialSearch={search}
        />
      )}

      {/* ── Controlled create dialog ── */}
      <SupplierItemCreateForm open={createOpen} setOpen={setCreateOpen} />
    </div>
  )
}

function ContactRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border bg-background/70 px-3 py-2.5 backdrop-blur">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
        <Icon className="h-3.5 w-3.5 text-primary" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[9px] font-semibold tracking-wider text-muted-foreground uppercase">
          {label}
        </p>
        <p className="text-sm leading-tight font-medium break-words">{value}</p>
      </div>
    </div>
  )
}

function ContactField({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-3 bg-background/70 p-4 backdrop-blur">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
        <Icon className="h-3.5 w-3.5 text-primary" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[9px] font-semibold tracking-wider text-muted-foreground uppercase">
          {label}
        </p>
        <p className="text-sm leading-tight font-medium break-words">{value}</p>
      </div>
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
  accent = false,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  accent?: boolean
}) {
  return (
    <div className="bg-background p-4">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p
        className={cn(
          "truncate text-sm font-semibold tabular-nums",
          accent && "text-primary"
        )}
      >
        {value}
      </p>
    </div>
  )
}

export default Index
