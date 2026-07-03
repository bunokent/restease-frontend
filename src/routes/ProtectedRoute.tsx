import { useAuth } from "@/contexts/AuthContext.tsx"
import { Navigate, Outlet } from "react-router-dom"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"

const ProtectedRoute = ()=> {
  const { loading, user } = useAuth();

  if (loading) return <LoadingAnimation />

  if (!user)  return <Navigate to="auth/login" replace />

  return <Outlet/>
}

export default ProtectedRoute;