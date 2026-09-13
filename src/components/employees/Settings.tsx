import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Settings as SettingsIcon,
    LogOut,
    User,
    Loader2,
    Users,
    Check,
    ChevronRight,
} from "lucide-react";
import type { AxiosError } from "axios";
import { toast } from "sonner";

import { useAuth } from "@/contexts/AuthContext";
import { logout, switchRole, getUserRoles } from "@/services/auth.service";
import type { Role } from "@/types/hris.type.ts";

import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export default function Settings() {
    const { user, setUser } = useAuth();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(false);

    // Roles state
    const [roles, setRoles] = useState<Role[]>([]);
    const [loadingRoles, setLoadingRoles] = useState(true);
    const [roleSheetOpen, setRoleSheetOpen] = useState(false);
    const [switching, setSwitching] = useState(false);

    // Fetch roles when the settings sheet is available
    useEffect(() => {
        let cancelled = false;

        async function loadRoles() {
            try {
                setLoadingRoles(true);
                const data = await getUserRoles();
                if (!cancelled) setRoles(data?.data ?? []);
            } catch (error) {
                if (!cancelled) {
                    console.error("Failed to load roles", error);
                    // Silent — roles are optional
                }
            } finally {
                if (!cancelled) setLoadingRoles(false);
            }
        }

        loadRoles();
        return () => {
            cancelled = true;
        };
    }, []);

    const hasMultipleRoles = roles.length > 1;
    const activeRoleName = user?.active_role;

    async function handleLogout() {
        setLoading(true);
        try {
            await logout();
            setUser(null);
            navigate("/auth/login", { replace: true });
        } catch (error) {
            const axiosError = error as AxiosError<{ message?: string }>;
            toast.error(
                axiosError.response?.data?.message ?? "Logout failed"
            );
        } finally {
            setLoading(false);
        }
    }

    async function handleSwitchRole(role: Role) {
        if (role.name === activeRoleName) {
            setRoleSheetOpen(false);
            return;
        }

        try {
            setSwitching(true);
            const data = await switchRole({ role: role.id });
            toast.success(data?.message ?? "Role switched");

            // Update local user context so UI reflects the new role
            if (user) {
                setUser({ ...user, active_role: role.name });
                navigate(`/${role.name.toLowerCase()}/home`, { replace: true });
            }

            setRoleSheetOpen(false);
        } catch (error) {
            const axiosError = error as AxiosError<{ message?: string }>;
            toast.error(
                axiosError.response?.data?.message ??
                    "Failed to switch role"
            );
        } finally {
            setSwitching(false);
        }
    }

    if (loading) {
        return (
            <div className="fixed inset-0 `z-100` flex items-center justify-center bg-background/80 backdrop-blur-sm">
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
        <>
            <Sheet>
                <SheetTrigger className="inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent">
                    <SettingsIcon className="size-5" />
                </SheetTrigger>

                <SheetContent
                    side="bottom"
                    className="
                        mx-3 rounded-t-3xl
                        px-4 pt-6
                        pb-[calc(env(safe-area-inset-bottom)+1.5rem)]
                        max-h-[85vh] overflow-y-auto
                    "
                >
                    <SheetHeader>
                        <SheetTitle>Settings</SheetTitle>
                    </SheetHeader>

                    <div className="mt-6 space-y-2">
                        {/* Profile */}
                        <Button
                            variant="ghost"
                            size="lg"
                            className="w-full justify-start"
                        >
                            <User className="mr-2 size-4" />
                            Profile
                        </Button>

                        {/* Switch Role — only when multiple roles exist */}
                        {hasMultipleRoles && (
                            <Button
                                variant="ghost"
                                size="lg"
                                className="w-full justify-between"
                                onClick={() => setRoleSheetOpen(true)}
                                disabled={loadingRoles}
                            >
                                <span className="flex items-center">
                                    <Users className="mr-2 size-4" />
                                    Switch Role
                                </span>
                                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <span className="capitalize">
                                        {activeRoleName ?? "—"}
                                    </span>
                                    <ChevronRight className="h-4 w-4" />
                                </span>
                            </Button>
                        )}

                        <Separator />

                        {/* Logout */}
                        <Button
                            variant="ghost"
                            size="lg"
                            onClick={handleLogout}
                            className="w-full justify-start text-destructive hover:text-destructive"
                        >
                            <LogOut className="mr-2 size-4" />
                            Logout
                        </Button>
                    </div>
                </SheetContent>
            </Sheet>

            {/* Nested role-picker sheet */}
            <Sheet open={roleSheetOpen} onOpenChange={setRoleSheetOpen}>
                <SheetContent
                    side="bottom"
                    className="
                        mx-3 rounded-t-3xl
                        px-4 pt-6
                        pb-[calc(env(safe-area-inset-bottom)+1.5rem)]
                        max-h-[85vh] overflow-y-auto
                    "
                >
                    <SheetHeader>
                        <SheetTitle>Switch Role</SheetTitle>
                    </SheetHeader>

                    <div className="mt-4 space-y-1">
                        {roles.map((role) => {
                            const isActive = role.name === activeRoleName;
                            return (
                                <button
                                    key={role.id}
                                    type="button"
                                    onClick={() => handleSwitchRole(role)}
                                    disabled={switching}
                                    className={cn(
                                        "flex w-full items-center justify-between rounded-lg px-3 py-3 text-sm",
                                        "transition-colors",
                                        "disabled:opacity-60",
                                        isActive
                                            ? "bg-primary/10 text-primary"
                                            : "hover:bg-muted"
                                    )}
                                >
                                    <span className="capitalize font-medium">
                                        {role.name}
                                    </span>
                                    {isActive && (
                                        <Check className="h-4 w-4" />
                                    )}
                                    {!isActive && switching && (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </SheetContent>
            </Sheet>
        </>
    );
}