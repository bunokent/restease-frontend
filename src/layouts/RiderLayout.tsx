import { Outlet, useNavigation } from "react-router-dom"
import { LoaderPinwheel } from "lucide-react"

import RiderNavbar from "@/components/rider/RiderNavbar"

const RiderLayout = () => {
  const { state } = useNavigation()
  const isLoading = state === "loading"

  return (
    <div className="min-h-screen bg-background">
      <main className="pb-16">
        {isLoading ? (
          <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
            <LoaderPinwheel className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <Outlet />
        )}
      </main>

      <RiderNavbar />
    </div>
  )
}

export default RiderLayout
