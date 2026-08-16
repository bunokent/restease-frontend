import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar.tsx"
import { Outlet, useNavigation } from "react-router-dom"
import { LoaderPinwheel } from "lucide-react"
import AdminSidebar from "@/components/sidebars/AdminSidebar.tsx"

const AdminLayout = () => {
  const { state } = useNavigation()
  const isLoading = state === "loading"

  return (
    <SidebarProvider>
      <AdminSidebar />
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

export default AdminLayout
