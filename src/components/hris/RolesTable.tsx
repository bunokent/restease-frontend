import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import { Edit, EyeIcon, Search, Users, X } from "lucide-react"
import { Button } from "../ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import type { Employee, EmployeeRolePagination } from "@/types/hris.type.ts"
import React, { useEffect, useLayoutEffect, useRef, useState } from "react"
import RolesEditFormDialog from "./RolesEditFormDialog.tsx"

interface Props {
  employees?: EmployeeRolePagination | null
  initialSearch?: string
  initialRole?: string
  onSearch?: (term: string) => void
  onRoleChange?: (role: string) => void
  onPageChange?: (page: number) => void
  setSelectedEmployee: React.Dispatch<React.SetStateAction<Employee | null>>
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
}

const AVATAR_COLORS = [
  "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
  "bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300",
  "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
  "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
  "bg-cyan-100 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300",
]

const initials = (emp: Employee) =>
  `${emp.f_name?.[0] ?? ""}${emp.l_name?.[0] ?? ""}`.toUpperCase() || "?"

const avatarClass = (id: string) =>
  AVATAR_COLORS[id.charCodeAt(0) % AVATAR_COLORS.length]

// Restore search focus across the route remount triggered by a search navigation.
let pendingSearchFocusAt = 0

const RolesTable = ({
  employees,
  initialSearch = "",
  initialRole = "",
  onSearch,
  onRoleChange,
  onPageChange,
  setSelectedEmployee,
  setOpen,
}: Props) => {
  const rows = employees?.data ?? []
  const roles = employees?.roles ?? []

  const roleLabel = (value: unknown) => {
    const selected = roles.find((role) => String(role.id) === String(value))

    return selected?.display_name ?? selected?.name ?? "All Roles"
  }

  const pagination = employees ?? {
    current_page: 1,
    from: 0,
    to: 0,
    total: 0,
    last_page: 1,
    prev_page_url: null,
    next_page_url: null,
  }

  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null)
  const [openUpdate, setOpenUpdate] = useState<boolean>(false)

  // ── Search state ──
  const [search, setSearch] = useState(initialSearch)
  const lastSubmittedRef = useRef(initialSearch)
  const inputRef = useRef<HTMLInputElement>(null)

  // Restore focus after the component remounts from a search navigation.
  // Skips the very first mount (flag is 0) so there's no autofocus on load,
  // but keeps the caret in place while the user is typing/searched.
  useLayoutEffect(() => {
    if (!pendingSearchFocusAt) return
    if (Date.now() - pendingSearchFocusAt > 2000) {
      pendingSearchFocusAt = 0
      return
    }
    const el = inputRef.current
    if (el && document.activeElement !== el) {
      el.focus()
      const len = el.value.length
      try {
        el.setSelectionRange(len, len)
      } catch {
        /* noop */
      }
      pendingSearchFocusAt = 0
    }
  })

  useEffect(() => {
    if (initialSearch !== lastSubmittedRef.current) {
      setSearch(initialSearch)
      lastSubmittedRef.current = initialSearch
    }
  }, [initialSearch])

  // Debounced autosearch
  useEffect(() => {
    if (search === lastSubmittedRef.current) return

    const timeout = setTimeout(() => {
      const value = search.trim()
      lastSubmittedRef.current = value
      pendingSearchFocusAt = Date.now()
      onSearch?.(value)
    }, 400)

    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const handleClearSearch = () => {
    setSearch("")
    lastSubmittedRef.current = ""
    pendingSearchFocusAt = Date.now()
    onSearch?.("")
  }

  const isEmpty = rows.length === 0

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      {/* Search + role filter header */}
      <div className="flex flex-col gap-3 border-b px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
          Employee Roles
        </h2>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Role
            </span>
            <Select
              value={initialRole || "all"}
              onValueChange={(value) => onRoleChange?.(value ?? "all")}
            >
              <SelectTrigger
                className="h-9 w-full cursor-pointer sm:w-[170px]"
                aria-label="Filter by role"
              >
                <SelectValue placeholder="All Roles">
                  {(value) => roleLabel(value)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {roles.map((role) => (
                  <SelectItem key={role.id} value={String(role.id)}>
                    {role.display_name || role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={inputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by first name..."
              className="h-9 pr-9 pl-9"
            />
            {search && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
            <Users
              className="h-10 w-10 text-blue-500 dark:text-blue-400"
              strokeWidth={1.5}
            />
          </div>
          <h3 className="mb-1 text-base font-semibold text-gray-900 dark:text-white">
            No Employees Found
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {search || initialRole
              ? "No employees match the current search or role filter."
              : "Employees will appear here once added."}
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="border-b bg-muted/40 hover:bg-muted/40">
              <TableHead className="h-12 w-[110px] pl-5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Code
              </TableHead>
              <TableHead className="h-12 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Employee
              </TableHead>
              <TableHead className="h-12 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Roles
              </TableHead>
              <TableHead className="h-12 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Permissions
              </TableHead>
              <TableHead className="h-12 w-[120px] pr-5 text-right text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {rows.map((employee) => {
              const roles = employee.user?.roles ?? []
              const permissions = employee.user?.permissions ?? []

              return (
                <TableRow
                  key={employee.id}
                  className="group border-b transition-colors last:border-0 hover:bg-muted/40"
                >
                  {/* Code */}
                  <TableCell className="pl-5">
                    <span className="inline-flex items-center rounded-md border bg-muted/50 px-2 py-0.5 font-mono text-xs font-medium text-muted-foreground">
                      {employee.code}
                    </span>
                  </TableCell>

                  {/* Avatar + full name */}
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${avatarClass(
                          employee.id
                        )}`}
                      >
                        {initials(employee)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-foreground">
                          {employee.l_name}, {employee.f_name}{" "}
                          {employee.m_name ? `${employee.m_name[0]}.` : ""}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          {employee.user?.email ?? "—"}
                        </div>
                      </div>
                    </div>
                  </TableCell>

                  {/* Roles */}
                  <TableCell>
                    {roles.length > 0 ? (
                      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                        {roles.map((role, idx) => (
                          <li
                            key={idx}
                            className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary ring-1 ring-primary/20 ring-inset"
                          >
                            {role.name}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        No roles
                      </span>
                    )}
                  </TableCell>

                  {/* Permissions */}
                  <TableCell>
                    {permissions.length > 0 ? (
                      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                        {permissions.map((permission, idx) => (
                          <li
                            key={idx}
                            className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-border ring-inset"
                          >
                            {permission.name}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        No permissions
                      </span>
                    )}
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="pr-5 text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        title="View"
                        className="h-8 w-8 cursor-pointer rounded-lg text-muted-foreground transition-colors hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/40 dark:hover:text-blue-400"
                        onClick={() => {
                          setSelectedEmployee(employee)
                          setOpen(true)
                        }}
                      >
                        <EyeIcon className="h-4 w-4" />
                        <span className="sr-only">View</span>
                      </Button>

                      <Button
                        size="icon"
                        variant="ghost"
                        title="Edit"
                        className="h-8 w-8 cursor-pointer rounded-lg text-muted-foreground transition-colors hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40 dark:hover:text-amber-400"
                        onClick={() => {
                          setCurrentEmployee(employee)
                          setOpenUpdate(true)
                        }}
                      >
                        <Edit className="h-4 w-4" />
                        <span className="sr-only">Edit</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}

      {/* Pagination footer */}
      {!isEmpty && (
        <div className="flex items-center justify-between border-t px-5 py-3 text-sm">
          <span className="text-muted-foreground">
            Showing {pagination.from ?? 0}–{pagination.to ?? 0} of{" "}
            {pagination.total ?? 0}
          </span>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="cursor-pointer"
              disabled={!pagination.prev_page_url}
              onClick={() => onPageChange?.(pagination.current_page - 1)}
            >
              Previous
            </Button>

            <span className="text-muted-foreground">
              Page {pagination.current_page} of {pagination.last_page}
            </span>

            <Button
              size="sm"
              variant="outline"
              className="cursor-pointer"
              disabled={!pagination.next_page_url}
              onClick={() => onPageChange?.(pagination.current_page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {currentEmployee && (
        <RolesEditFormDialog
          employeeId={currentEmployee.id}
          open={openUpdate}
          setOpen={setOpenUpdate}
        />
      )}
    </div>
  )
}

export default RolesTable
