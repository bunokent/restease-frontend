import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    LogOut,
    User,
    Loader2,
    Users,
    Check,
    ChevronRight,
    Megaphone, // ✅ Changed from Bell to Megaphone
    ShieldCheck,
} from "lucide-react";
import type { AxiosError } from "axios";
import { toast } from "sonner";

import { useAuth } from "@/contexts/AuthContext";
import { logout, switchRole, getUserRoles } from "@/services/auth.service";
import type { Role } from "@/types/hris.type";


import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import ChangePasswordDialog from "@/components/auth/ChangePasswordDialog";
import { cn } from "@/lib/utils";

interface SettingRowProps {
    icon?: React.ComponentType<{ className?: string }>;
    label: string;
    description?: string;
    onClick?: () => void;
    right?: React.ReactNode;
    destructive?: boolean;
    className?: string;
}

function SettingRow({
    icon: Icon,
    label,
    description,
    onClick,
    right,
    destructive,
    className,
}: SettingRowProps) {
    const content = (
        <>
            {Icon && (
                <span
                    className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                        destructive
                            ? "bg-destructive/10 text-destructive"
                            : "bg-muted text-muted-foreground"
                    )}
                >
                    <Icon className="h-4 w-4" />
                </span>
            )}
            <div className="min-w-0 flex-1 text-left">
                <p className={cn("truncate text-sm font-medium", destructive && "text-destructive")}>
                    {label}
                </p>
                {description && (
                    <p className="truncate text-xs text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {right}
        </>
    );

    const baseClass = cn(
        "flex w-full items-center gap-3 px-4 py-3.5 transition-colors",
        onClick && "hover:bg-muted/50 active:bg-muted",
        "focus-visible:outline-none focus-visible:bg-muted/50",
        className
    );

    if (onClick) {
        return (
            <button type="button" onClick={onClick} className={baseClass} aria-label={description ? `${label}. ${description}` : label}>
                {content}
            </button>
        );
    }

    return <div className={baseClass}>{content}</div>;
}

function SettingGroup({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="mt-5">
            <h2 className="px-4 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {title}
            </h2>
            <div className="mx-4 overflow-hidden rounded-xl border bg-card shadow-sm">
                <div className="divide-y">{children}</div>
            </div>
        </section>
    );
}

export default function Settings() {
    const { user, setUser } = useAuth();
    const navigate = useNavigate();

    const [loggingOut, setLoggingOut] = useState(false);
    const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
    const [changePasswordOpen, setChangePasswordOpen] = useState(false);

    const [roles, setRoles] = useState<Role[]>([]);
    const [loadingRoles, setLoadingRoles] = useState(true);
    const [roleSheetOpen, setRoleSheetOpen] = useState(false);
    const [switching, setSwitching] = useState(false);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                setLoadingRoles(true);
                const data = await getUserRoles();
                if (!cancelled) setRoles(data?.data ?? []);
            } catch (error) {
                if (!cancelled) console.error("Failed to load roles", error);
            } finally {
                if (!cancelled) setLoadingRoles(false);
            }
        })();
        return () => { cancelled = true; };
    }, []);

    const hasMultipleRoles = roles.length > 1;
    const activeRoleName = user?.active_role;

    async function handleLogout() {
        setLoggingOut(true);
        try {
            await logout();
            setUser(null);
            navigate("/auth/login", { replace: true });
        } catch (error) {
            const axiosError = error as AxiosError<{ message?: string }>;
            toast.error(axiosError.response?.data?.message ?? "Logout failed");
        } finally {
            setLoggingOut(false);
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
            if (user) {
                setUser({ ...user, active_role: role.name });
                // ✅ Dynamically route to the correct dashboard based on role
                navigate(`/${role.name.toLowerCase()}/home`, { replace: true });
            }
            setRoleSheetOpen(false);
        } catch (error) {
            const axiosError = error as AxiosError<{ message?: string }>;
            toast.error(axiosError.response?.data?.message ?? "Failed to switch role");
        } finally {
            setSwitching(false);
        }
    }

    if (loggingOut) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">Signing out...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-2xl pb-24">
            <header className="px-4 pt-6">
                <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Manage your account and preferences
                </p>
            </header>

            <SettingGroup title="Account">
                <SettingRow
                    icon={User}
                    label="Profile"
                    description="View your personal information"
                    onClick={() => {
                        const role = user?.active_role?.toLowerCase() || "driver";
                        navigate(`/${role}/profile`);
                    }}
                    right={<ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
                />

                {loadingRoles ? (
                    <div className="flex items-center gap-3 px-4 py-3.5">
                        <Skeleton className="h-9 w-9 rounded-full" />
                        <div className="flex-1 space-y-1.5">
                            <Skeleton className="h-3.5 w-24" />
                            <Skeleton className="h-3 w-32" />
                        </div>
                    </div>
                ) : (
                    hasMultipleRoles && (
                        <SettingRow
                            icon={Users}
                            label="Switch role"
                            description={`Currently: ${activeRoleName ?? "—"}`}
                            onClick={() => setRoleSheetOpen(true)}
                            right={<ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
                        />
                    )
                )}
            </SettingGroup>

            {/* Replaced "Notifications" with "Announcements" */}
            <SettingGroup title="Announcements">
                <SettingRow
                    icon={Megaphone}
                    label="Announcements"
                    description="View the latest news and updates"
                    onClick={() => {
                        // Dynamically route to the announcement page based on the active role
                        const role = user?.active_role?.toLowerCase() || "rider";
                        navigate(`/${role}/announcement`);
                    }}
                    right={<ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
                />
            </SettingGroup>

            <SettingGroup title="Security">
                <SettingRow
                    icon={ShieldCheck}
                    label="Change password"
                    description="Update your account password"
                    onClick={() => setChangePasswordOpen(true)}
                    right={<ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
                />
            </SettingGroup>

            <section className="mt-5">
                <div className="mx-4 overflow-hidden rounded-xl border bg-card shadow-sm">
                    <SettingRow
                        icon={LogOut}
                        label="Logout"
                        onClick={() => setConfirmLogoutOpen(true)}
                        destructive
                    />
                </div>
            </section>

            <p className="mt-6 text-center text-xs text-muted-foreground">
                Version 1.0.0
            </p>

            {/* Role picker sheet remains exactly the same */}
            <Sheet open={roleSheetOpen} onOpenChange={setRoleSheetOpen}>
                <SheetContent side="bottom" className="mx-auto max-w-md rounded-t-2xl px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
                    <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-muted-foreground/20" />
                    <SheetHeader className="px-3 pb-3 text-left">
                        <SheetTitle className="text-base">Switch role</SheetTitle>
                        <SheetDescription className="text-xs">
                            Choose which role you want to use
                        </SheetDescription>
                    </SheetHeader>
                    <Separator />
                    <ul className="mt-2 max-h-[60vh] overflow-y-auto pb-2">
                        {loadingRoles ? (
                            Array.from({ length: 3 }).map((_, i) => (
                                <li key={i} className="flex items-center justify-between px-3 py-3">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-4 w-4 rounded" />
                                </li>
                            ))
                        ) : roles.length === 0 ? (
                            <li className="px-3 py-8 text-center text-sm text-muted-foreground">
                                No roles available
                            </li>
                        ) : (
                            roles.map((role) => {
                                const isActive = role.name === activeRoleName;
                                return (
                                    <li key={role.id}>
                                        <button
                                            type="button"
                                            onClick={() => handleSwitchRole(role)}
                                            disabled={switching}
                                            className={cn(
                                                "flex w-full items-center justify-between rounded-lg px-3 py-3.5 text-sm transition-colors",
                                                "disabled:opacity-60",
                                                isActive ? "bg-primary/10 text-primary" : "hover:bg-muted active:bg-muted"
                                            )}
                                        >
                                            <span className="font-medium capitalize">{role.name}</span>
                                            {isActive ? <Check className="h-4 w-4" /> : switching ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                                        </button>
                                    </li>
                                );
                            })
                        )}
                    </ul>
                </SheetContent>
            </Sheet>

            <AlertDialog open={confirmLogoutOpen} onOpenChange={setConfirmLogoutOpen}>
                <AlertDialogContent className="max-w-sm">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Log out?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You'll need to sign in again to access your account.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="flex-row gap-2 sm:flex-row">
                        <AlertDialogCancel className="mt-0 flex-1">Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleLogout} className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Log out
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <ChangePasswordDialog open={changePasswordOpen} setOpen={setChangePasswordOpen} />
        </div>
    );
}