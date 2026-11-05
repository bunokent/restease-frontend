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

  // Turn "can.manage.purchase.orders" into "Manage Purchase Orders".
  const humanizePermission = (name: string) =>
    name
      .replace(/^can[._]/, "")
      .split(/[._]/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")

  const roles = employee.user?.roles ?? []
  const permissions = employee.user?.permissions ?? []
  const fullName = `${employee.f_name ?? ""} ${employee.l_name ?? ""}`.trim()

  return (
    <Dialog open={open} onOpenChange={() => setOpen(false)}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="sr-only">
          <DialogTitle>Employee Profile</DialogTitle>
          <DialogDescription>
            View employee roles and permissions
          </DialogDescription>
        </DialogHeader>

        {/* Hero header */}
        <div className="relative shrink-0 bg-muted/40 px-6 pt-8 pb-6">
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
                  {employee.code}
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

        <Separator className="shrink-0" />

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-6 py-6">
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
              <Badge
                variant="secondary"
                className="rounded-full px-2 font-mono text-[11px] tabular-nums"
              >
                {permissions.length}
              </Badge>
            </div>

            {permissions.length > 0 ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {permissions.map((permission, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 rounded-lg border border-emerald-200/70 bg-emerald-50/60 p-3 transition-colors hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/45"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm leading-tight font-medium break-words text-foreground">
                        {humanizePermission(permission.name)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-border/60 bg-muted/30 px-3 py-4 text-center text-sm text-muted-foreground italic">
                No permissions assigned
              </p>
            )}
          </section>
        </div>

        <Separator className="shrink-0" />

        {/* Footer stats */}
        <div className="grid shrink-0 grid-cols-2 bg-muted/40">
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
