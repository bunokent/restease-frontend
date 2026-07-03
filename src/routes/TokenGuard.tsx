import { validateToken } from "@/services/auth.service.ts"
import { useEffect, useState } from "react"
import { Navigate, Outlet, useSearchParams } from "react-router-dom"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { ROLE_ROUTES } from "@/routes/roleroutes.ts"
import BadRequest from "@/pages/errors/BadRequest.tsx"

const TokenGuard = () => {
  const { user } = useAuth()
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? "";
  const tokenType = searchParams.get('token_type') ?? "";

  const [badRequest, setIsBadRequest] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (user) return;

    const validate = async () => {
      setLoading(true)
      try {
        await validateToken(token, tokenType)
      } catch (error) {
          console.error(error)
          setIsBadRequest(true);
      } finally {
        setLoading(false);
      }
    }
    validate()
  }, [token, tokenType, user])

  if (loading) return <LoadingAnimation />

  if (user)
    return <Navigate to={ROLE_ROUTES[user.active_role]} replace={true} />

  if (badRequest) return <BadRequest />

  return <Outlet />;
}

export default TokenGuard;