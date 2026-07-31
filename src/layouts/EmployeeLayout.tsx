import { Outlet, useNavigation } from "react-router-dom";
import { LoaderPinwheel } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

import EmployeeNavbar from "@/components/employees/EmployeeNavbar";
import Settings from "@/components/employees/Settings";

const EmployeeLayout = () => {
  const { state } = useNavigation();
  const isLoading = state === "loading";
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b bg-background px-4">
        <div>
          <h1 className="text-lg font-semibold capitalize">
            {user?.active_role} Portal
          </h1>
        </div>

        <Settings />
      </header>

      <main className="pb-16">
        {isLoading ? (
          <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
            <LoaderPinwheel className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <Outlet />
        )}
      </main>

      <EmployeeNavbar />
    </div>
  );
};

export default EmployeeLayout;