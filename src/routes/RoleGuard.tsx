import { useAuth } from "@/contexts/AuthContext.tsx"
import Unauthorized from "@/pages/errors/Unauthorized.tsx"
import { Outlet } from "react-router-dom"

interface Props {
  allowedRole: string[],
}

const RoleGuard = ({allowedRole}: Props) => {
  const {user, loading} = useAuth();

  if (loading) return <div>Loading ...</div>

  const hasRole = allowedRole.some(role => role === user?.active_role)

  if (!hasRole) {
    return <Unauthorized />
  }

  return <Outlet />;
}

export default RoleGuard;