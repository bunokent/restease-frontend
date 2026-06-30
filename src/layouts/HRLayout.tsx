import { SidebarProvider, SidebarTrigger} from "@/components/ui/sidebar.tsx"
import { Outlet, useNavigation } from "react-router-dom"
import HRSidebar from "@/components/sidebars/HRSidebar.tsx"
import { LoaderPinwheel } from "lucide-react"


const HRLayout = () => {
  const { state } = useNavigation();
  const isLoading = state === "loading";

  return (
    <SidebarProvider>
      <HRSidebar />
      <main className="flex w-full flex-col">
        <div>
          <SidebarTrigger />
        </div>
        { isLoading ?
          <div className="w-full h-full flex items-center justify-center ">
            <LoaderPinwheel className="animate-spin"/>
          </div>
          : <Outlet />
        }
      </main>
    </SidebarProvider>
  )
}

export default HRLayout;