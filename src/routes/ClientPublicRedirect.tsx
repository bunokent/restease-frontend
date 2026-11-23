import { useAuth } from "@/contexts/AuthContext.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import { Navigate, Outlet, useLocation } from "react-router-dom"

/**
 * Visitor-only guard for public marketing/pre-registration pages.
 * Signed-in clients are sent back into the client portal; pre-register deep
 * links carry the package id so the client pre-order dialog can preselect it.
 * Other roles keep their existing access to these pages.
 */
const ClientPublicRedirect = () => {
  const { loading, user } = useAuth()
  const location = useLocation()

  if (loading) return <LoadingAnimation />

  if (user?.active_role !== "client") return <Outlet />

  const match = location.pathname.match(/^\/services\/([^/]+)\/pre-register\/?$/)
  const packageId = match?.[1]
  const to = packageId
    ? `/client/packages?preorder=${encodeURIComponent(packageId)}`
    : location.pathname.startsWith("/pre-register")
      ? "/client/packages"
      : "/client"

  return <Navigate to={to} replace />
}

export default ClientPublicRedirect
