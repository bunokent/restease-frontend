import { useCallback, useEffect, useMemo, useState } from "react"
import { Checkbox } from "@/components/ui/checkbox.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Button } from "@/components/ui/button.tsx"
import type {
  EditRoleRequest,
  Employee,
  Permission,
  Role,
} from "@/types/hris.type.ts"
import {
  editEmployeeRoles,
  fetchEmployeeRoles,
  fetchRolePermissions,
} from "@/services/hris.service.ts"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import * as React from "react"
import { Card } from "@/components/ui/card.tsx"
import { Avatar, AvatarFallback } from "@/components/ui/avatar.tsx"
import { Badge } from "@/components/ui/badge.tsx"
import { Spinner } from "@/components/ui/spinner.tsx"
import { ShieldCheck, Sparkles } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import { useRevalidator } from "react-router-dom"

const ALLOWED_MULTI_ROLES = ["painter", "carpenter"]

export interface EmpRolesEditLoaderType {
  empData: {
    roles: Role["id"][]
    permissions: Permission["id"][]
    employee: Employee
  }
  roles: Role[]
}

interface Props {
  employeeId: string
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
}

const RolesEditFormDialog = ({ employeeId, open, setOpen }: Props) => {
  const [empData, setEmpData] = useState<
    EmpRolesEditLoaderType["empData"] | null
  >(null)
  const [roles, setRoles] = useState<Role[]>([])

  const [oldData, setOldData] = useState<EditRoleRequest | null>(null)
  const [data, setData] = useState<EditRoleRequest | null>(null)

  const [loading, setLoading] = useState<boolean>(false)
  const [loadingData, setLoadingData] = useState<boolean>(false)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const revalidator = useRevalidator()

  // Fetch employee roles + all role permissions whenever the dialog opens
  useEffect(() => {
    if (!open || !employeeId) return

    let isMounted = true

    const loadData = async () => {
      try {
        setLoadingData(true)

        const [empRoles, allRoles] = await Promise.all([
          fetchEmployeeRoles(employeeId),
          fetchRolePermissions(),
        ])

        if (!isMounted) return

        const loadedEmpData: EmpRolesEditLoaderType["empData"] = empRoles.data
        const loadedRoles: Role[] = allRoles.data ?? []

        setEmpData(loadedEmpData)
        setRoles(loadedRoles)

        const initial: EditRoleRequest = {
          roles: loadedEmpData.roles,
          permissions: loadedEmpData.permissions,
        }

        setOldData(initial)
        setData(initial)
      } catch (error) {
        const axiosError = error as AxiosError

        if (isMounted) {
          if (axiosError.response) {
            const status = axiosError.response.status

            if (status === 400) {
              toast.error(
                // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                // @ts-expect-error
                axiosError.response.data?.message ?? "Something went wrong"
              )
            } else {
              toast.error("Failed to load roles")
            }
          } else {
            toast.error("Failed to load roles")
          }
        }
        console.error(axiosError)
      } finally {
        if (isMounted) {
          setLoadingData(false)
        }
      }
    }

    loadData()

    return () => {
      isMounted = false
    }
  }, [open, employeeId])

  const getPermissions = useCallback(
    (roleIds: number[]) => {
      const selectedRoles = roles.filter((role) => roleIds.includes(role.id))
      const tempPermissions = selectedRoles.flatMap((role) => role.permissions)

      return [
        ...new Map(
          tempPermissions
            .filter((perm): perm is Permission => perm != null)
            .map((perm) => [perm.id, perm])
        ).values(),
      ]
    },
    [roles]
  )

  const permissions: Permission[] = useMemo(() => {
    if (!data) return []
    return getPermissions(data.roles)
  }, [data, getPermissions])

  function numArraysEqual(arr1: number[], arr2: number[]): boolean {
    if (arr1.length !== arr2.length) return false
    const sorted1 = [...arr1].sort((a, b) => a - b)
    const sorted2 = [...arr2].sort((a, b) => a - b)
    return sorted1.every((value, index) => value === sorted2[index])
  }

  const isRoleSelectionValid = useCallback(() => {
    if (!data) return true
    const selectedRoles = roles.filter((role) => data.roles.includes(role.id))
    const selectedRoleNames = selectedRoles.map((role) => role.name)

    if (selectedRoles.length > 1) {
      const allAreAllowed = selectedRoleNames.every((name) =>
        ALLOWED_MULTI_ROLES.includes(name)
      )
      const hasAllowed = selectedRoleNames.some((name) =>
        ALLOWED_MULTI_ROLES.includes(name)
      )

      return hasAllowed && allAreAllowed
    }

    return true
  }, [data, roles])

  const isRoleDisabled = useCallback(
    (roleId: number) => {
      if (!data) return false

      const role = roles.find((r) => r.id === roleId)
      if (!role) return false

      const selectedRoles = roles.filter((r) => data.roles.includes(r.id))
      const selectedRoleNames = selectedRoles.map((r) => r.name)

      if (selectedRoles.length === 0) return false
      if (data.roles.includes(roleId)) return false

      const hasNonAllowed = selectedRoleNames.some(
        (name) => !ALLOWED_MULTI_ROLES.includes(name)
      )
      if (hasNonAllowed) return true

      if (ALLOWED_MULTI_ROLES.includes(role.name)) return false

      const allSelectedAreAllowed = selectedRoleNames.every((name) =>
        ALLOWED_MULTI_ROLES.includes(name)
      )

      if (allSelectedAreAllowed && selectedRoles.length > 0) {
        return !ALLOWED_MULTI_ROLES.includes(role.name)
      }

      return false
    },
    [data, roles]
  )

  function handleOpenChange(next: boolean) {
    if ((loading || loadingData) && !next) return
    setOpen(next)

    if (!next) {
      setEmpData(null)
      setRoles([])
      setOldData(null)
      setData(null)
    }
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!data) return

    setLoading(true)

    if (!isRoleSelectionValid()) {
      toast.error("Only Painter and Carpenter can have multiple roles")
      setLoading(false)
      return
    }

    try {
      const response = await editEmployeeRoles(employeeId ?? "", data)

      const updated: EditRoleRequest = {
        permissions: response?.data.permissions,
        roles: response?.data.roles,
      }

      setOldData(updated)
      setData(updated)

      toast.success(response?.message)
      setErrors(null)
      setOpen(false)
      revalidator.revalidate()
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.status === 400) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        toast.error(axiosError.response?.data.message ?? "Something went wrong")
      } else if (axiosError.status === 422) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        setErrors(axiosError.response?.data.errors)
      }
    } finally {
      setLoading(false)
    }
  }

  const isBusy = loading || loadingData
  const hasNoChanges =
    oldData && data
      ? numArraysEqual(oldData.roles, data.roles) &&
        numArraysEqual(oldData.permissions, data.permissions)
      : true

  // Get full name + initials once so we don't repeat logic in JSX
  const employee = empData?.employee
  const fullName = employee
    ? `${employee.f_name} ${employee.m_name ? `${employee.m_name} ` : ""}${employee.l_name}`.trim()
    : ""
  const initials = employee
    ? `${employee.f_name?.[0] ?? ""}${employee.l_name?.[0] ?? ""}`.toUpperCase()
    : "?"
  console.log(errors)

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <ShieldCheck className="h-5 w-5 text-muted-foreground" />
            Edit Roles & Permissions
          </DialogTitle>
          <DialogDescription>
            Assign roles and permissions for this employee.
          </DialogDescription>
        </DialogHeader>

        {loadingData ? (
          <div className="flex flex-1 items-center justify-center gap-2 py-20">
            <Spinner className="spin-in" />
            <span className="text-sm text-muted-foreground">
              Loading roles...
            </span>
          </div>
        ) : !empData || !data ? (
          <div className="flex flex-1 items-center justify-center py-20">
            <p className="text-sm text-muted-foreground italic">
              No employee data available
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
              {/* Employee Card */}
              <Card className="border-border/60 shadow-sm">
                <div className="flex items-center gap-4 p-5">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="bg-primary text-sm font-semibold text-primary-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-semibold text-foreground">
                      {fullName}
                    </h3>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      {employee?.code}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Roles Section */}
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                    Roles
                  </h3>
                  <Badge variant="secondary">
                    {data.roles.length} selected
                  </Badge>
                  {data.roles.length > 1 && (
                    <Badge variant="default" className="gap-1">
                      <Sparkles className="h-3 w-3" />
                      Multi-Role
                    </Badge>
                  )}
                </div>
                {errors?.roles && (
                  <p className="text-[12px] text-red-400">{errors.roles}</p>
                )}

                <div className="grid grid-cols-1 gap-2 rounded-lg border border-border/40 bg-muted/30 p-4 sm:grid-cols-2">
                  {roles.map((role) => {
                    const isDisabled = isRoleDisabled(role.id)
                    const isAllowedRole = ALLOWED_MULTI_ROLES.includes(
                      role.name
                    )
                    const isChecked = data.roles.includes(role.id)

                    return (
                      <div
                        key={role.id}
                        className={`flex items-start gap-3 rounded-lg border bg-muted/40 p-3 transition-colors dark:bg-muted/40 ${
                          isChecked
                            ? "border-emerald-500/40 bg-emerald-500/10 dark:bg-emerald-500/15"
                            : ""
                        } ${isDisabled ? "opacity-50" : ""}`}
                      >
                        <Checkbox
                          id={`role-${role.id}`}
                          className="mt-0.5"
                          checked={isChecked}
                          disabled={loading || isDisabled}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              const currentSelected = roles.filter((r) =>
                                data.roles.includes(r.id)
                              )
                              const currentNames = currentSelected.map(
                                (r) => r.name
                              )
                              const hasAllowed = currentNames.some((name) =>
                                ALLOWED_MULTI_ROLES.includes(name)
                              )

                              if (
                                hasAllowed &&
                                !ALLOWED_MULTI_ROLES.includes(role.name)
                              ) {
                                toast.error(
                                  "Only Painter and Carpenter can have multiple roles"
                                )
                                return
                              }

                              const hasNonAllowed = currentNames.some(
                                (name) => !ALLOWED_MULTI_ROLES.includes(name)
                              )
                              if (hasNonAllowed && currentSelected.length > 0) {
                                toast.error(
                                  "Only Painter and Carpenter can have multiple roles"
                                )
                                return
                              }

                              // Permissions this role provides that the user
                              // originally had — auto-restore them so unchecking
                              // and rechecking a role doesn't lose permissions.
                              const rolePermIds = (role.permissions ?? [])
                                .map((p) => p?.id)
                                .filter((id): id is number => id != null)

                              const originalForRole = rolePermIds.filter((id) =>
                                empData.permissions.includes(id)
                              )

                              setData((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      roles: [...prev.roles, role.id],
                                      permissions: [
                                        ...new Set([
                                          ...prev.permissions,
                                          ...originalForRole,
                                        ]),
                                      ],
                                    }
                                  : prev
                              )
                            } else {
                              const remainingRoles = data.roles.filter(
                                (r) => r !== role.id
                              )
                              const availablePermissions = getPermissions(
                                remainingRoles
                              ).flatMap((p) => p?.id)

                              setData((prev) =>
                                prev
                                  ? {
                                      roles: remainingRoles,
                                      permissions:
                                        remainingRoles.length === 0
                                          ? []
                                          : prev.permissions.filter((p) =>
                                              availablePermissions.includes(p)
                                            ),
                                    }
                                  : prev
                              )
                            }
                          }}
                        />
                        <div className="grid gap-0.5 leading-none">
                          <Label
                            htmlFor={`role-${role.id}`}
                            className={`text-sm font-medium ${
                              isChecked &&
                              "font-medium text-emerald-700 dark:text-emerald-400"
                            } ${
                              isDisabled
                                ? "cursor-not-allowed"
                                : "cursor-pointer"
                            }`}
                          >
                            {role.display_name}
                          </Label>
                          {isAllowedRole && (
                            <span className="text-[11px] font-medium text-purple-600">
                              Multi-role allowed
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {data.roles.length > 1 && !isRoleSelectionValid() && (
                  <p className="text-sm text-destructive">
                    Only Painter and Carpenter roles can be combined with other
                    roles
                  </p>
                )}
              </section>

              {/* Permissions Section */}
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                    Permissions
                  </h3>
                  {permissions.length > 0 && (
                    <Badge variant="secondary">
                      {data.permissions.length} of {permissions.length} selected
                    </Badge>
                  )}
                </div>
                {errors?.permissions && (
                  <p className="text-[12px] text-red-400">
                    {errors?.permissions[0]}
                  </p>
                )}

                <div className="min-h-25 rounded-lg border border-border/40 bg-muted/30 p-4">
                  {permissions.length !== 0 ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {permissions.map((permission) => {
                        const isChecked = data.permissions.includes(
                          permission.id
                        )

                        return (
                          <div
                            key={permission.id}
                            className={`flex items-center gap-3 rounded-lg border bg-muted/40 p-3 transition-colors dark:bg-muted/40 ${
                              isChecked
                                ? "border-emerald-500/40 bg-emerald-500/10 dark:bg-emerald-500/15"
                                : ""
                            }`}
                          >
                            <Checkbox
                              id={`permission-${permission.id}`}
                              checked={isChecked}
                              disabled={loading}
                              onCheckedChange={(checked) =>
                                checked
                                  ? setData((prev) =>
                                      prev
                                        ? {
                                            ...prev,
                                            permissions: [
                                              ...prev.permissions,
                                              permission.id,
                                            ],
                                          }
                                        : prev
                                    )
                                  : setData((prev) =>
                                      prev
                                        ? {
                                            ...prev,
                                            permissions: [
                                              ...prev.permissions.filter(
                                                (perm) => perm !== permission.id
                                              ),
                                            ],
                                          }
                                        : prev
                                    )
                              }
                            />
                            <Label
                              htmlFor={`permission-${permission.id}`}
                              className={`cursor-pointer text-sm ${
                                isChecked
                                  ? "font-medium text-emerald-700 dark:text-emerald-400"
                                  : ""
                              }`}
                            >
                              {permission.name}
                            </Label>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="flex h-full items-center justify-center py-8">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground italic">
                          No permissions available
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground/60">
                          Select a role to view permissions
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </div>

            <DialogFooter className="mx-0 mb-0 border-t bg-muted/30 px-6 py-4 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setErrors(null)
                  handleOpenChange(false)
                }}
                disabled={isBusy}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  isBusy ||
                  hasNoChanges ||
                  (data.roles.length > 1 && !isRoleSelectionValid())
                }
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    Saving Roles
                    <Spinner className="spin-in" />
                  </div>
                ) : (
                  "Save Roles"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default RolesEditFormDialog
