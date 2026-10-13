import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { User, Users, Key, CheckCircle2, Mail, Phone } from "lucide-react"
import { Badge } from "@/components/ui/badge.tsx"
import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog.tsx"
import type { Employee } from "@/types/hris.type.ts"

interface Props {
  employee: Employee
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  open: boolean
}

const RoleDialog = ({ employee, setOpen, open }: Props) => {
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.charAt(0) ?? ""}${lastName?.charAt(0) ?? ""}`.toUpperCase()
  }

  const roles = employee.user?.roles ?? []
  const permissions = employee.user?.permissions ?? []
  const fullName = `${employee.f_name ?? ""} ${employee.l_name ?? ""}`.trim()

  return (
    <Dialog open={open} onOpenChange={() => setOpen(false)}>
      <DialogContent className="!w-fit max-w-[90vw] min-w-[360px] gap-0 overflow-hidden p-0 sm:!max-w-none">
        <DialogHeader className="sr-only">
          <DialogTitle>Employee Profile</DialogTitle>
          <DialogDescription>
            View employee roles and permissions
          </DialogDescription>
        </DialogHeader>

        {/* Hero header */}
        <div className="relative bg-muted/40 px-6 pt-8 pb-6">
          <div className="flex items-start gap-4">
            <Avatar className="h-16 w-16 shrink-0 ring-4 ring-background">
              <AvatarFallback className="bg-primary text-lg font-semibold text-primary-foreground">
                {getInitials(employee.f_name, employee.l_name)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1 pt-1">
              <h2 className="truncate text-lg leading-tight font-semibold text-foreground">
                {fullName}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <Badge
                  variant="outline"
                  className="gap-1 border-border/60 bg-background/60 text-xs font-normal backdrop-blur"
                >
                  <User className="h-3 w-3" />
                  EMP-{employee.code}
                </Badge>
              </div>
            </div>
          </div>

          {/* Contact hints (only render if present) */}
          {(employee.user?.email || employee.contact_number) && (
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
              {employee.user?.email && (
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Mail className="h-3 w-3 shrink-0" />
                  <span className="truncate">{employee.user.email}</span>
                </span>
              )}
              {employee.contact_number && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3 w-3 shrink-0" />
                  {employee.contact_number}
                </span>
              )}
            </div>
          )}
        </div>

        <Separator />

        {/* Body */}
        <div className="space-y-6 px-6 py-6">
          {/* Roles */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-6">
              <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                <Users className="h-3.5 w-3.5" />
                Assigned Roles
              </h3>
              <span className="text-xs text-muted-foreground">
                {roles.length}
              </span>
            </div>

            {roles.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {roles.map((role, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="rounded-full px-3 py-1 text-sm font-medium"
                  >
                    {role.name}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-border/60 bg-muted/30 px-3 py-4 text-center text-sm text-muted-foreground italic">
                No roles assigned
              </p>
            )}
          </section>

          {/* Permissions */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-6">
              <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                <Key className="h-3.5 w-3.5" />
                Permissions
              </h3>
              <span className="text-xs text-muted-foreground">
                {permissions.length}
              </span>
            </div>

            {permissions.length > 0 ? (
              permissions.length > 1 ? (
                <div className="grid grid-cols-[max-content_max-content] gap-x-6 gap-y-2.5">
                  {permissions.map((permission, index) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="w-fit gap-2 rounded-full border-border/60 bg-background px-4 py-2 text-sm"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                      {permission.name}
                    </Badge>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {permissions.map((permission, index) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="gap-2 rounded-full border-border/60 bg-background px-4 py-2 text-sm"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                      {permission.name}
                    </Badge>
                  ))}
                </div>
              )
            ) : (
              <p className="rounded-lg border border-dashed border-border/60 bg-muted/30 px-3 py-4 text-center text-sm text-muted-foreground italic">
                No permissions assigned
              </p>
            )}
          </section>
        </div>

        <Separator />

        {/* Footer stats */}
        <div className="grid grid-cols-2 bg-muted/40">
          <div className="flex flex-col items-center justify-center gap-0.5 border-r border-border/60 py-4">
            <span className="text-2xl leading-none font-semibold text-foreground">
              {roles.length}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              Roles
            </span>
          </div>
          <div className="flex flex-col items-center justify-center gap-0.5 py-4">
            <span className="text-2xl leading-none font-semibold text-foreground">
              {permissions.length}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              Permissions
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default RoleDialog
