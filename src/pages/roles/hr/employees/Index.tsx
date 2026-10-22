import { Button } from "@/components/ui/button.tsx"
import {
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"
import EmployeesTable from "@/components/hris/EmployeesTable.tsx"
import { fetchEmployees } from "@/services/hris.service.ts"
import type { EmployeePagination } from "@/types/hris.type.ts"
import { useState, type ComponentType } from "react"
import EmployeeCreateFormDialog from "@/components/hris/EmployeeCreateFormDialog"
import { Badge } from "@/components/ui/badge.tsx"
import { Users, UserCheck, UserMinus, UserX, Plus } from "lucide-react"
import type { AxiosError } from "axios"
import { cn } from "@/lib/utils"

// eslint-disable-next-line react-refresh/only-export-components
export const empIndexLoader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const url = new URL(request.url)
    const search = url.searchParams.get("search") ?? ""
    const page = url.searchParams.get("page") ?? "1"
    const role = url.searchParams.get("role") ?? ""

    const response = await fetchEmployees({ search, page, role })

    return response.data as EmployeePagination
  } catch (error) {
    const axiosError = error as AxiosError

    console.error(axiosError)
    return null
  }
}

const Index = () => {
  const data = useLoaderData<EmployeePagination | null>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const employeeSearchParam = searchParams.get("search") ?? ""
  const roleParam = searchParams.get("role")
  const roleSearchParam = roleParam && roleParam !== "all" ? roleParam : ""

  const [openCreate, setOpenCreate] = useState(false)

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

  const handleRoleChange = (role: string) => {
    const params = new URLSearchParams(searchParams)

    if (role && role !== "all") {
      params.set("role", role)
    } else {
      params.delete("role")
    }

    // Reset to page 1 on every new filter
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
  const resigned = data?.stats?.resigned ?? 0
  const terminated = data?.stats?.terminated ?? 0

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* ─── Hero header ─── */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="gap-1.5 rounded-full text-xs font-medium"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                Human Resources
              </Badge>
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Manage People
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <Users className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Employees
              </h1>
            </div>

            <p className="max-w-xl text-sm text-muted-foreground">
              Browse and manage employee records, review their contact details,
              and keep their personal information up to date.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              size="lg"
              className="cursor-pointer shadow-sm"
              onClick={() => setOpenCreate(true)}
            >
              <Plus className="mr-1 h-4 w-4" />
              Add Employee
            </Button>
          </div>
        </div>

        {/* Stat strip */}
        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat
            label="Total Employees"
            value={String(total)}
            icon={Users}
            valueClassName="text-foreground"
          />
          <Stat
            label="Active"
            value={String(active)}
            icon={UserCheck}
            valueClassName="text-green-600 dark:text-green-500"
            dot="bg-green-500"
          />
          <Stat
            label="Resigned"
            value={String(resigned)}
            icon={UserMinus}
            valueClassName="text-amber-600 dark:text-amber-500"
            dot="bg-amber-500"
          />
          <Stat
            label="Terminated"
            value={String(terminated)}
            icon={UserX}
            valueClassName="text-red-600 dark:text-red-500"
            dot="bg-red-500"
          />
        </div>
      </div>

      <EmployeesTable
        employees={data}
        initialSearch={employeeSearchParam}
        initialRole={roleSearchParam}
        onSearch={handleSearch}
        onRoleChange={handleRoleChange}
        onPageChange={handlePageChange}
      />

      <EmployeeCreateFormDialog open={openCreate} setOpen={setOpenCreate} />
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
  icon: ComponentType<{ className?: string }>
  valueClassName?: string
  dot?: string
}) {
  return (
    <div className="bg-background p-4">
      <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p
        className={cn(
          "mt-2 flex items-center gap-2 text-2xl font-semibold",
          valueClassName
        )}
      >
        {dot && <span className={cn("h-2 w-2 rounded-full", dot)} />}
        {value}
      </p>
    </div>
  )
}

export default Index
