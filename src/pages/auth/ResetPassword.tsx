import UpdatePassword from "@/components/auth/UpdatePassword.tsx"
import { useSearchParams } from "react-router-dom"

const ResetPassword = () => {
  const [searchParam] = useSearchParams()

  const token = searchParam.get("token") ?? ""
  return (
    <div className="w-full">
      <UpdatePassword
        title={"Reset your Password"}
        token={token}
        token_type={"forgot_password"}
      />
    </div>
  )
}

export default ResetPassword
