import { validateToken } from "@/services/auth.service.ts"
import { useEffect, useState } from "react"
import { Navigate, Outlet, useSearchParams } from "react-router-dom"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { ROLE_ROUTES } from "@/routes/roleroutes.ts"
import BadRequest from "@/pages/errors/BadRequest.tsx"

const SetupGuard = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const {user} = useAuth();

  const [badRequest, setIsBadRequest] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    const validate = async () => {
      setLoading(true)
      try {
        await validateToken(token ?? "")
      } catch (error) {
          console.error(error)
          setIsBadRequest(true);
      } finally {
        setLoading(false);
      }
    }
    validate()
  }, [token])


  if (user) return <Navigate to={ROLE_ROUTES[user.active_role]} replace={true} />

  if (loading) return <LoadingAnimation />

  if (badRequest) return <BadRequest />

  return <Outlet />;
}

export default SetupGuard;