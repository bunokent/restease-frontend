import React, { useState } from "react"
import { Link } from "react-router-dom"
import {
  Cross,
  Smartphone,
  Download,
  LogOut,
  Menu,
  ArrowRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { ROLE_ROUTES } from "@/routes/roleroutes"
import { logout } from "@/services/auth.service"
import type { AxiosError } from "axios"
import { toast } from "sonner"

export interface HeroSectionProps {
  authLoading: boolean
}

export const HeroSection = ({ authLoading }: HeroSectionProps) => {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { user: authUser, setUser } = useAuth()

  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await logout()
      setUser(null)
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(axiosError.response?.data?.message ?? "Logout failed")
    } finally {
      setLoggingOut(false)
    }
  }

  const handleScroll = () => {
    setIsScrolled(window.scrollY > 50)
  }

  React.useEffect(() => {
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const isClient = authUser?.active_role === "client"
  const navLinks = [
    { href: "#", label: "Home" },
    { href: "#announcement", label: "Announcements" },
    { href: "#services", label: "Services" },
    { href: "#about", label: "About" },
    { href: "#testimonials", label: "Testimonials" },
    { href: "#contact", label: "Contact" },
  ]

  const getInitials = (first?: string, last?: string) => {
    const f = first?.trim()?.[0] ?? ""
    const l = last?.trim()?.[0] ?? ""
    const initials = (f + l).toUpperCase()
    return initials || "?"
  }

  return (
    <nav
      className={cn(
        "fixed top-0 z-50 w-full transition-all duration-300",
        isScrolled
          ? "border-b bg-background/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/60"
          : "bg-transparent"
      )}
    >
      <div className="container mx-auto flex items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center space-x-2">
          <Cross
            className={cn(
              "h-8 w-8",
              isScrolled ? "text-primary" : "text-white"
            )}
          />
          <div className="flex flex-col leading-tight">
            <span
              className={cn(
                "text-xl font-bold sm:text-2xl",
                isScrolled ? "text-foreground" : "text-white"
              )}
            >
              St. William
            </span>
            <span
              className={cn(
                "text-[10px] font-light sm:text-xs",
                isScrolled ? "text-muted-foreground" : "text-gray-300"
              )}
            >
              Funeral Homes
            </span>
          </div>
        </div>

        <div className="hidden items-center space-x-8 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={cn(
                "transition-colors hover:text-primary",
                isScrolled ? "text-muted-foreground" : "text-white"
              )}
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="flex items-center space-x-3">
          {authLoading ? (
            <div className="hidden h-10 w-24 md:block" />
          ) : isClient ? (
            <DropdownMenu>
              <DropdownMenuTrigger>
                <button
                  className={cn(
                    "hidden h-10 w-10 items-center justify-center rounded-full border text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 md:flex",
                    isScrolled
                      ? "border-border bg-background text-foreground hover:bg-muted"
                      : "border-white/30 bg-white/10 text-white backdrop-blur hover:bg-white/20"
                  )}
                  aria-label="Open client menu"
                >
                  {getInitials(
                    authUser?.client?.f_name,
                    authUser?.client?.l_name
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <div className="flex flex-col px-2 py-1.5">
                  <span className="truncate text-sm font-semibold">
                    {[authUser?.client?.f_name, authUser?.client?.l_name]
                      .filter(Boolean)
                      .join(" ") || "Client"}
                  </span>
                  <span className="truncate text-xs font-normal text-muted-foreground">
                    {authUser?.email}
                  </span>
                </div>
                <DropdownMenuSeparator />
                <div className="flex items-start gap-2 px-2 py-2 text-xs leading-5 text-muted-foreground">
                  <Smartphone className="h-4 w-4 shrink-0 text-primary" />
                  <span>
                    Your Client Dashboard is available in the RestEase mobile
                    app.
                  </span>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled
                  title="The RestEase mobile app is coming soon"
                  className="cursor-not-allowed"
                >
                  <Download className="mr-2 h-4 w-4" /> Download App
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    if (!loggingOut) handleLogout()
                  }}
                  disabled={loggingOut}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  {loggingOut ? "Logging out…" : "Logout"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : authUser ? (
            <Button
              className="hidden md:inline-flex"
              variant={isScrolled ? "default" : "secondary"}
              size="default"
            >
              <Link
                to={ROLE_ROUTES[authUser.active_role]}
                className="inline-flex items-center gap-2 whitespace-nowrap"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          ) : (
            <Button
              className="hidden md:inline-flex"
              variant={isScrolled ? "default" : "secondary"}
              size="default"
            >
              <Link
                to="/auth/login"
                className="inline-flex items-center gap-2 whitespace-nowrap"
              >
                Login
              </Link>
            </Button>
          )}

          <Button
            variant={isScrolled ? "default" : "secondary"}
            size="icon"
            className="md:hidden"
            aria-label="Open menu"
            aria-expanded={isMobileMenuOpen}
            onClick={() => setIsMobileMenuOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent side="right" className="w-72 gap-0 p-0">
          <SheetHeader className="border-b px-5 py-4 pr-12 text-left">
            <SheetTitle>Menu</SheetTitle>
            <SheetDescription className="sr-only">
              Site navigation and account actions
            </SheetDescription>
          </SheetHeader>

          <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2.5 text-base font-medium text-foreground transition-colors hover:bg-muted hover:text-primary"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="border-t p-4">
            {isClient ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    {getInitials(
                      authUser?.client?.f_name,
                      authUser?.client?.l_name
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {[authUser?.client?.f_name, authUser?.client?.l_name]
                        .filter(Boolean)
                        .join(" ") || "Client"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {authUser?.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg bg-muted p-3 text-xs leading-5 text-muted-foreground">
                  <Smartphone className="h-4 w-4 shrink-0 text-primary" />
                  <span>
                    Your Client Dashboard is available in the RestEase mobile
                    app.
                  </span>
                </div>

                <Button
                  className="w-full"
                  variant="outline"
                  disabled
                  title="The RestEase mobile app is coming soon"
                >
                  <Download className="mr-2 h-4 w-4" /> Download App
                </Button>

                <Button
                  className="w-full"
                  onClick={handleLogout}
                  disabled={loggingOut}
                >
                  <LogOut className="mr-2 h-4 w-4" />{" "}
                  {loggingOut ? "Logging out…" : "Logout"}
                </Button>
              </div>
            ) : (
              <Button className="w-full">
                {authUser ? (
                  <Link
                    to={ROLE_ROUTES[authUser.active_role]}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Go to Dashboard
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                ) : (
                  <Link
                    to="/auth/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Login
                  </Link>
                )}
              </Button>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </nav>
  )
}
