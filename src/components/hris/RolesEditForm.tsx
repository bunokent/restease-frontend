import { Checkbox } from "@/components/ui/checkbox.tsx"
import { Label } from "@/components/ui/label.tsx"
import { useCallback, useMemo, useState } from "react"
import { Button } from "@/components/ui/button.tsx"
import type { EditRoleRequest, Permission } from "@/types/hris.type.ts"
import { editEmployeeRoles } from "@/services/hris.service.ts"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import * as React from "react"
import { Card } from "@/components/ui/card.tsx"
import { Avatar, AvatarFallback } from "@/components/ui/avatar.tsx"
import { Badge } from "@/components/ui/badge.tsx"
import type { EmpRolesEditLoaderType } from "@/pages/roles/hr/roles/Edit.tsx"

interface Props extends EmpRolesEditLoaderType {
  id: string
}

const RolesEditForm = ({ roles, empData, id }: Props) => {
  const [oldData, setOldData] = useState<EditRoleRequest>({
    roles: empData.roles,
    permissions: empData.permissions,
  })
  const [data, setData] = useState<EditRoleRequest>(oldData)
  const [loading, setLoading] = useState<boolean>(false)

  const getPermissions = useCallback(
    (roleIds: number[]) => {
      const selectedRoles = roles.filter((role) => roleIds.includes(role.id))
      const tempPermissions = selectedRoles.flatMap((role) => role.permissions)

      return [
        ...new Map(tempPermissions.map((perm) => [perm.id, perm])).values(),
      ]
    },
    [roles]
  )

  const permissions: Permission[] = useMemo(() => {
    return getPermissions(data.roles)
  }, [data.roles, getPermissions])

  function numArraysEqual(arr1: number[], arr2: number[]): boolean {
    if (arr1.length !== arr2.length) return false
    const sorted1 = arr1.sort((a, b) => a - b)
    const sorted2 = arr2.sort((a, b) => a - b)
    return sorted1.every((value, index) => value === sorted2[index])
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    setLoading(true)
    e.preventDefault()

    try {
      const response = await editEmployeeRoles(id ?? "", data)

      setOldData({
        permissions: response?.data.permissions,
        roles: response?.data.roles,
      })
      setData({
        permissions: response?.data.permissions,
        roles: response?.data.roles,
      })

      toast.success(response?.message)
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.status === 400) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        toast.error(axiosError.response?.data.message ?? "Something went wrong")
      }
    } finally {
      setLoading(false)
    }
  }
  return (
    <div>
      <Card className="mb-2 w-full rounded-b-none border-border/40 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center gap-4 p-5">
          <Avatar className="h-12 w-12 ring-2 ring-primary/5">
            <AvatarFallback className="bg-linear-to-br from-blue-600 to-blue-700 text-sm font-semibold text-white">
              {empData.employee.f_name?.[0]}
              {empData.employee.l_name?.[0]}
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="text-base font-semibold text-foreground">
              {empData.employee.f_name}{" "}
              {empData.employee.m_name && `${empData.employee.m_name} `}
              {empData.employee.l_name}
            </h3>
            <p className="font-mono text-sm text-muted-foreground">
              EMP-{empData.employee.code}
            </p>
          </div>
        </div>
      </Card>
      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Roles Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <p className="text-lg font-semibold text-foreground">Roles</p>
            <Badge variant="secondary" className="ml-2">
              {data.roles.length} selected
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-border/40 bg-muted/30 p-4">
            {roles &&
              roles.map((role, index) => (
                <div className="flex items-center space-x-2" key={index}>
                  <Checkbox
                    id={`role-${role.id}`}
                    checked={data.roles.includes(role.id)}
                    onCheckedChange={(checked) => {
                      if (checked)
                        setData((prev) => ({
                          ...prev,
                          roles: [...prev.roles, role.id],
                        }))
                      else {
                        const remainingRoles = data.roles.filter(
                          (r) => r !== role.id
                        )
                        const availablePermissions = getPermissions(
                          remainingRoles
                        ).flatMap((p) => p.id)

                        setData((prev) => ({
                          roles: remainingRoles,
                          permissions:
                            remainingRoles.length === 0
                              ? []
                              : prev.permissions.filter((p) =>
                                  availablePermissions.includes(p)
                                ),
                        }))
                      }
                    }}
                    disabled={loading}
                  />
                  <Label
                    htmlFor={`role-${role.id}`}
                    className="cursor-pointer text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    {role.name}
                  </Label>
                </div>
              ))}
          </div>
        </div>

        {/* Permissions Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <p className="text-lg font-semibold text-foreground">Permissions</p>
            {permissions.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {data.permissions.length} selected
              </Badge>
            )}
          </div>
          <div className="min-h-25 rounded-lg border border-border/40 bg-muted/30 p-4">
            {permissions.length !== 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {permissions.map((permission, index) => (
                  <div className="flex items-center space-x-2" key={index}>
                    <Checkbox
                      id={`permission-${permission.id}`}
                      checked={data.permissions.includes(permission.id)}
                      onCheckedChange={(checked) =>
                        checked
                          ? setData((prev) => ({
                              ...prev,
                              permissions: [...prev.permissions, permission.id],
                            }))
                          : setData((prev) => ({
                              ...prev,
                              permissions: [
                                ...prev.permissions.filter(
                                  (perm) => perm !== permission.id
                                ),
                              ],
                            }))
                      }
                      disabled={loading}
                    />
                    <Label
                      htmlFor={`permission-${permission.id}`}
                      className="cursor-pointer text-sm leading-none font-medium"
                    >
                      {permission.name}
                    </Label>
                  </div>
                ))}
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
        </div>

        {/* Submit Button */}
        <Button
          className="h-11 w-full text-base font-medium transition-all"
          type="submit"
          disabled={
            (numArraysEqual(oldData.roles, data.roles) &&
              numArraysEqual(oldData.permissions, data.permissions)) ||
            loading
          }
        >
          {loading ? (
            <>
              <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Saving Roles...
            </>
          ) : (
            "Save Roles"
          )}
        </Button>
      </form>
    </div>
  )
}

export default RolesEditForm
