import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import { Edit, EyeIcon } from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "../ui/button.tsx"
import * as React from "react"
import type { Employee } from "@/types/hris.type.ts"

interface Props {
  employees: Employee[]
  setSelectedEmployee: React.Dispatch<React.SetStateAction<Employee | null>>
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
}

const RolesTable = ({ employees, setSelectedEmployee, setOpen }: Props) => {
  return (
    <Table className="overflow-hidden rounded-xl border shadow-sm">
      <TableHeader className="border-b bg-muted/40">
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-25 px-4 py-3.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Code
          </TableHead>
          <TableHead className="px-4 py-3.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Last Name
          </TableHead>
          <TableHead className="px-4 py-3.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            First Name
          </TableHead>
          <TableHead className="px-4 py-3.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Roles
          </TableHead>
          <TableHead className="px-4 py-3.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Permissions
          </TableHead>
          <TableHead className="px-4 py-3.5 text-right text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Actions
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {employees.map((employee) => (
          <TableRow
            key={employee.id}
            className="border-b border-border/50 transition-colors duration-150 hover:bg-muted/30"
          >
            {/* Code */}
            <TableCell className="px-4 py-3.5 font-mono text-sm font-medium text-foreground">
              {employee.code}
            </TableCell>

            {/* Last Name */}
            <TableCell className="px-4 py-3.5 font-medium text-foreground">
              {employee.l_name}
            </TableCell>

            {/* First Name */}
            <TableCell className="px-4 py-3.5 text-foreground">
              {employee.f_name}
            </TableCell>

            {/* Roles – pill-style, using shadcn primary colors */}
            <TableCell className="px-4 py-3.5">
              <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {employee.user?.roles &&
                  employee.user.roles.map((role, idx) => (
                    <li
                      key={idx}
                      className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary ring-1 ring-primary/20 ring-inset"
                    >
                      {role.name}
                    </li>
                  ))}
              </ul>
            </TableCell>

            {/* Permissions – pill-style, using shadcn muted colors */}
            <TableCell className="px-4 py-3.5">
              <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {employee?.user &&
                  employee.user.permissions.map((permission, idx) => (
                    <li
                      key={idx}
                      className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-border ring-inset"
                    >
                      {permission.name}
                    </li>
                  ))}
              </ul>
            </TableCell>

            {/* Actions – clean ghost buttons with shadcn hover states */}
            <TableCell className="px-4 py-3.5">
              <div className="flex justify-end gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 cursor-pointer rounded-md text-green-600 transition-colors hover:bg-accent hover:text-green-500"
                  onClick={() => {
                    setSelectedEmployee(employee)
                    setOpen(true)
                  }}
                >
                  <EyeIcon className="h-4 w-4" />
                  <span className="sr-only">View</span>
                </Button>
                <Link to={`${employee.id}/edit`}>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 cursor-pointer rounded-md text-orange-600 transition-colors hover:bg-accent hover:text-orange-500"
                  >
                    <Edit className="h-4 w-4" />
                    <span className="sr-only">Edit</span>
                  </Button>
                </Link>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export default RolesTable
