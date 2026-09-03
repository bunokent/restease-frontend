import UpdatePassword from "@/components/auth/UpdatePassword.tsx"
import { useSearchParams } from "react-router-dom"

const Setup = () => {
  const [searchParam] = useSearchParams()

  const token = searchParam.get("token") ?? ""

  return (
    <div className="w-full">
      <UpdatePassword
        title={"Setup your account"}
        token={token}
        token_type={"setup"}
      />
    </div>
  )
}

export default Setup
