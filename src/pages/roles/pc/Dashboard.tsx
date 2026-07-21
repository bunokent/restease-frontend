import { Button } from "@/components/ui/button.tsx"
import { Navigate } from "react-router-dom"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { logout } from "@/services/auth.service.ts"
import { useAuth } from "@/contexts/AuthContext.tsx"

const Dashboard = () => {
  const { setUser } = useAuth()

  async function handleLogout() {
    try {
      const response = await logout()

      setUser(null)
      toast.success(response?.message)

      return <Navigate to="auth/login" />
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.status === 500) {
        toast.error("There was an unexpected error. Please try again later.")
      }
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center text-3xl font-extrabold">
      <div>Property Custodian Home Page</div>
      <Button className="mt-2 cursor-pointer" onClick={handleLogout}>
        Logout
      </Button>
    </div>
  )
}

export default Dashboard
