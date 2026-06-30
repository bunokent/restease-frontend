import { useAuth } from "@/contexts/AuthContext.tsx"
import Unauthorized from "@/pages/errors/Unauthorized.tsx"
import { Outlet } from "react-router-dom"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"

interface Props {
  allowedRole: string[],
}

const RoleGuard = ({allowedRole}: Props) => {
  const {user, loading} = useAuth();

  if (loading) return <LoadingAnimation />

  const hasRole = allowedRole.some(role => role === user?.active_role)

  if (!hasRole) {
    return <Unauthorized />
  }

  return <Outlet />;
}

export default RoleGuard;