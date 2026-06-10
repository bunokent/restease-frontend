import { Button } from "@/components/ui/button.tsx"
import { Navigate } from "react-router-dom"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { logout } from "@/services/auth.service.ts"
import { useAuth } from "@/contexts/AuthContext.tsx"

const Home = () => {
  const {setUser} = useAuth();

  async function handleLogout() {
    try {
      const response = await logout();

      setUser(null);
      toast.success(response?.message)

      return <Navigate to="auth/login" />
    } catch (error) {
      const axiosError = error as AxiosError;

      if (axiosError.status === 500) {
        toast.error("There was an unexpected error. Please try again later.")
      }
    }
  }

  return (
      <div className="flex min-h-screen items-center justify-center text-3xl font-extrabold flex-col">
        <div>Property Custodian Home Page</div>
        <Button className="cursor-pointer mt-2" onClick={handleLogout}>Logout</Button>
      </div>
  )
}

export default Home;