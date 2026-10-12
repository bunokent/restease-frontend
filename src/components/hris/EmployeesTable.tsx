import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import { Edit, EyeIcon, Phone, Users } from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "../ui/button.tsx"
import type { Employee } from "@/types/hris.type.ts"
import { useState } from "react"
import EmployeeEditFormDialog from "./EmployeeEditFormDialog.tsx"

interface Props {
  employees: Employee[]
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

const EmployeesTable = ({ employees }: Props) => {
  const [openUpdate, setOpenUpdate] = useState<boolean>(false)
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null)
  if (!employees.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
        <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
          <Users
            className="h-10 w-10 text-blue-500 dark:text-blue-400"
            strokeWidth={1.5}
          />
        </div>
        <h3 className="mb-1 text-base font-semibold text-gray-900 dark:text-white">
          No employees yet
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Employees will appear here once added.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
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
              Contact
            </TableHead>
            <TableHead className="h-12 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Email
            </TableHead>
            <TableHead className="h-12 w-[120px] pr-5 text-right text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {employees.map((employee) => (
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
                      {employee.f_name} {employee.m_name ?? ""}{" "}
                      {employee.l_name}
                    </div>
                  </div>
                </div>
              </TableCell>

              {/* Contact number */}
              <TableCell>
                {employee.contact_number ? (
                  <span className="inline-flex items-center gap-1.5 text-sm text-foreground">
                    <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                    {employee.contact_number}
                  </span>
                ) : (
                  <span className="text-sm text-muted-foreground">—</span>
                )}
              </TableCell>

              {/* Email */}
              <TableCell>
                <span className="text-sm text-muted-foreground">
                  {employee.user?.email ?? "—"}
                </span>
              </TableCell>

              {/* Actions */}
              <TableCell className="pr-5 text-right">
                <div className="flex justify-end gap-1">
                  <Link to={employee.id}>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="View"
                      className="h-8 w-8 cursor-pointer rounded-lg text-muted-foreground transition-colors hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/40 dark:hover:text-blue-400"
                    >
                      <EyeIcon className="h-4 w-4" />
                    </Button>
                  </Link>

                  <Button
                    variant="ghost"
                    size="icon"
                    title="Edit"
                    className="h-8 w-8 cursor-pointer rounded-lg text-muted-foreground transition-colors hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40 dark:hover:text-amber-400"
                    onClick={() => {
                      setCurrentEmployee(employee)
                      setOpenUpdate(true)
                    }}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {currentEmployee && (
        <EmployeeEditFormDialog
          employeeId={currentEmployee.id}
          open={openUpdate}
          setOpen={setOpenUpdate}
        />
      )}
    </div>
  )
}

export default EmployeesTable
