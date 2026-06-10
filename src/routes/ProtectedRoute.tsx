import { useAuth } from "@/contexts/AuthContext.tsx"
import { Navigate, Outlet } from "react-router-dom"

const ProtectedRoute = ()=> {
  const {loading, user} = useAuth();

  if (loading) return <div>Loading...</div>

  if (!user)  return <Navigate to="auth/login" replace />

  return <Outlet/>
}

export default ProtectedRoute;