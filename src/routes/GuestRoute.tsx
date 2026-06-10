import { useAuth } from "@/contexts/AuthContext.tsx"
import { Navigate, Outlet } from "react-router-dom"
import { ROLE_ROUTES } from "@/routes/roleroutes.ts"

const GuestRoute = () => {
  const {loading, user} = useAuth();

  if (loading) {
    return <div>loading...</div>
  }

  if (user) {
    return <Navigate to={ROLE_ROUTES[user.active_role]} replace/>
  }

  return <Outlet />
}

export default GuestRoute;