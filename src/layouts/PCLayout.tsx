import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar.tsx"
import { Outlet, useNavigation } from "react-router-dom"
import { LoaderPinwheel } from "lucide-react"
import PCSidebar from "@/components/sidebars/PCSidebar.tsx"

const PCLayout = () => {
  const { state } = useNavigation()
  const isLoading = state === "loading"

  return (
    <SidebarProvider>
      <PCSidebar />
      <main className="flex w-full flex-col">
        <div>
          <SidebarTrigger />
        </div>
        {isLoading ? (
          <div className="flex h-full w-full items-center justify-center">
            <LoaderPinwheel className="animate-spin" />
          </div>
        ) : (
          <Outlet />
        )}
      </main>
    </SidebarProvider>
  )
}

export default PCLayout
