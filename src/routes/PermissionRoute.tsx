import { LoadingAnimation } from "@/components/LoadingAnimation"
import { useAuth } from "@/contexts/AuthContext"
import Unauthorized from "@/pages/errors/Unauthorized"
import type { Permission } from "@/types/hris.type"
import { Outlet } from "react-router-dom"

type Props = {
  permission: Permission["name"]
}

const PermissionRoute = ({ permission }: Props) => {
  const { loading, user } = useAuth()

  if (loading) return <LoadingAnimation />

  const hasPermission = user?.permissions?.some((p) => p.name === permission)

  if (!hasPermission) {
    return <Unauthorized />
  }

  return <Outlet />
}

export default PermissionRoute
