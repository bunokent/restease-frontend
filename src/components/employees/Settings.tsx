import { useState } from "react";
import { Navigate } from "react-router-dom";
import {
  Settings as SettingsIcon,
  LogOut,
  User,
  Loader2,
} from "lucide-react";
import type { AxiosError } from "axios";

import { useAuth } from "@/contexts/AuthContext";
import { logout } from "@/services/auth.service";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export default function Settings() {
  const { setUser } = useAuth();

  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);

    try {
      await logout();

      setUser(null);

      return <Navigate to="/auth/login" replace />;
    } catch (error) {
      const axiosError = error as AxiosError;
      console.error(axiosError);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="fixed inset-0 z-100 flex items-center justify-center bg-background/80 backdrop-blur-sm">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-10 w-10 animate-spin" />
          <p className="text-sm text-muted-foreground">
            Logging out...
          </p>
        </div>
      </div>
    );
  }

  return (
    <Sheet>
        <SheetTrigger
          className="inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent"
        >
          <SettingsIcon className="size-5" />
        </SheetTrigger>

      <SheetContent side="bottom" className="mx-4 mb-4 max-h-[90vh] rounded-3xl overflow-y-auto px-2 py-2">
        <SheetHeader>
          <SheetTitle>Settings</SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-2">

          <Button
            variant="ghost"
            className="w-full justify-start"
          >
            <User className="mr-2 size-4" />
            Profile
          </Button>

          <Separator />

          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start text-destructive hover:text-destructive"
          >
            <LogOut className="mr-2 size-4" />
            Logout
          </Button>

        </div>
      </SheetContent>
    </Sheet>
  );
}