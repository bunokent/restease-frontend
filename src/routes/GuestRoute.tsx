import { useAuth } from "@/contexts/AuthContext.tsx"
import { Navigate, Outlet, useNavigation } from "react-router-dom"
import { ROLE_ROUTES } from "@/routes/roleroutes.ts"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"

const GuestRoute = () => {
  const navigation = useNavigation();
  const isRouteLoading = navigation.state === 'loading';
  const {loading, user} = useAuth();

  if (loading || isRouteLoading) {
    return <LoadingAnimation />;
  }

  if (user) {
    return <Navigate to={ROLE_ROUTES[user.active_role]} replace={true}/>
  }

  return <Outlet />
}

export default GuestRoute;