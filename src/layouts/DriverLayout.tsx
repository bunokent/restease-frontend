import { Outlet, useNavigation } from "react-router-dom"
import { LoaderPinwheel } from "lucide-react"

import DriverNavbar from "@/components/driver/DriverNavbar"

const DriverLayout = () => {
  const { state } = useNavigation()
  const isLoading = state === "loading"

  return (
    <div className="min-h-screen bg-background">
      
      <main className="pb-16">
        {isLoading ? (
         
          <div className="flex h-screen items-center justify-center">
            <LoaderPinwheel className="h-8 w-8 animate-spin text-teal-500" />
          </div>
        ) : (
          <Outlet />
        )}
      </main>

      <DriverNavbar />
    </div>
  )
}

export default DriverLayout