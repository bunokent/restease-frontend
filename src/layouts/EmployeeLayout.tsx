import { Outlet, useNavigation } from "react-router-dom";
import { LoaderPinwheel } from "lucide-react";

import EmployeeNavbar from "@/components/employees/EmployeeNavbar";

const EmployeeLayout = () => {
  const { state } = useNavigation();
  const isLoading = state === "loading";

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

      <EmployeeNavbar />
    </div>
  );
};

export default EmployeeLayout;