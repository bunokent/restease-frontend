import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { User, Users, Key, CheckCircle2 } from "lucide-react"
import type { EmployeeRolePermission } from "@/types/hris.type.ts"
import { Badge } from "@/components/ui/badge.tsx"
import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog.tsx"

interface Props {
  employee: EmployeeRolePermission
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  open: boolean
}

const RoleDialog = ({ employee, setOpen, open }: Props) => {
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
  }

  return (
    <Dialog open={open} onOpenChange={() => setOpen(false)}>
      <DialogContent className="max-w-md overflow-hidden p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Employee Profile</DialogTitle>
          <DialogDescription>
            View employee roles and permissions
          </DialogDescription>
        </DialogHeader>

        <Card className="w-full border-0 shadow-none">
          <CardHeader>
            <div className="flex items-center space-x-4">
              <Avatar className="h-14 w-14 border-2 border-white shadow-md">
                <AvatarFallback className="bg-primary text-lg font-semibold text-primary-foreground">
                  {getInitials(employee.f_name, employee.l_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <CardTitle className="text-xl font-bold">
                  {employee.f_name} {employee.l_name}
                </CardTitle>
                <div className="mt-1 flex items-center space-x-2">
                  <Badge variant="outline" className="text-xs font-normal">
                    <User className="mr-1 h-3 w-3" />
                    EMP-{employee.code}
                  </Badge>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-6">
            {/* Roles */}
            <div className="space-y-3">
              <h3 className="flex items-center text-sm font-semibold tracking-wider text-muted-foreground uppercase">
                <Users className="mr-2 h-4 w-4" />
                Assigned Roles
              </h3>
              <div className="flex flex-wrap gap-2">
                {employee.roles && employee.roles.length > 0 ? (
                  employee.roles.map((role, index) => (
                    <Badge
                      key={index}
                      variant="secondary"
                      className="px-3 py-1 text-sm font-medium"
                    >
                      {role.name}
                    </Badge>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground italic">
                    No roles assigned
                  </span>
                )}
              </div>
            </div>

            <Separator className="my-4" />

            {/* Permissions */}
            <div className="space-y-3">
              <h3 className="flex items-center text-sm font-semibold tracking-wider text-muted-foreground uppercase">
                <Key className="mr-2 h-4 w-4" />
                Permissions
              </h3>
              <div className="flex flex-wrap gap-2">
                {employee.user.permissions &&
                employee.user.permissions.length > 0 ? (
                  employee.user.permissions.map((permission, index) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="flex items-center border-primary/50 px-3 py-1 text-sm"
                    >
                      <CheckCircle2 className="mr-1 h-3 w-3 text-primary" />
                      {permission.name}
                    </Badge>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground italic">
                    No permissions assigned
                  </span>
                )}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="mt-6 rounded-lg bg-slate-50 p-3 dark:bg-slate-900">
              <div className="flex justify-around">
                <div className="text-center">
                  <div className="text-xl font-bold text-primary">
                    {employee.roles?.length || 0}
                  </div>
                  <div className="text-xs text-muted-foreground">Roles</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-primary">
                    {employee.user.permissions?.length || 0}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Permissions
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  )
}

export default RoleDialog
