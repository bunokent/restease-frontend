import React, { useState, useEffect } from "react"
import { Link, useLocation } from "react-router-dom"
import { motion } from "framer-motion"
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Heart,
  Cross,
  Users,
  ChevronRight,
  Star,
  Shield,
  Award,
  ArrowRight,
  Download,
  LogOut,
  Menu,
  Smartphone,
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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { useTheme } from "next-themes"
import LightRays from "@/components/react_bits/LightRays"
import AnnouncementsBanner from "@/components/announcements/AnnouncementsBanner"
import { useAuth } from "@/contexts/AuthContext"
import { ROLE_ROUTES } from "@/routes/roleroutes"
import ServicePackageSection from "@/components/plan/service_packages/ServicePackageSection"
import { fetchServicePackages } from "@/services/service-package.service"
import { getReviews } from "@/services/review.service"
import { logout } from "@/services/auth.service"
import { sendContactMessage } from "@/services/contact.service"
import type { ServicePackage } from "@/types/plan.type"
import type { Review } from "@/types/review.type"
import type { AxiosError } from "axios"
import { toast } from "sonner"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const Index = () => {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { theme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const { user, setUser, loading: authLoading } = useAuth()
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([])
  const [servicesLoading, setServicesLoading] = useState(true)
  const [reviews, setReviews] = useState<Review[]>([])
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [loggingOut, setLoggingOut] = useState(false)

  // Contact form state
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  })
  const [contactSubmitting, setContactSubmitting] = useState(false)

  const location = useLocation()
  const isClient = user?.active_role === "client"

  async function handleLogout() {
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

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setContactSubmitting(true)

    try {
      await sendContactMessage(contactForm)
      toast.success("Message sent! We'll get back to you soon.")
      setContactForm({ name: "", email: "", phone: "", message: "" })
    } catch (error: any) {
      const axiosError = error as AxiosError<{ message?: string; errors?: Record<string, string[]> }>
      const backendErrors = axiosError.response?.data?.errors
      if (backendErrors) {
        const firstError = Object.values(backendErrors)[0]?.[0]
        toast.error(firstError ?? "Validation failed. Please check your fields.")
      } else {
        toast.error(
          axiosError.response?.data?.message ??
            "Failed to send message. Please try again later.",
        )
      }
    } finally {
      setContactSubmitting(false)
    }
  }

  const getInitials = (first?: string, last?: string) => {
    const f = first?.trim()?.[0] ?? ""
    const l = last?.trim()?.[0] ?? ""
    const initials = (f + l).toUpperCase()
    return initials || "?"
  }

  useEffect(() => {
    if (!location.hash) return

    const id = location.hash.replace("#", "")
    const timer = setTimeout(() => {
      const el = document.getElementById(id)
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" })
      }
    }, 150)

    return () => clearTimeout(timer)
  }, [location.hash])

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetchServicePackages({ status: "active" })
        setServicePackages(res?.data?.service_packages ?? [])
      } catch (err) {
        console.error(" Failed to load services:", err)
      } finally {
        setServicesLoading(false)
      }
    }
    load()
  }, [])

  useEffect(() => {
    const loadReviews = async () => {
      try {
        const data = await getReviews()
        setReviews(data)
      } catch (err) {
        console.error("Failed to load reviews:", err)
      } finally {
        setReviewsLoading(false)
      }
    }
    loadReviews()
  }, [])

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const isDarkMode = mounted && (theme === "dark" || resolvedTheme === "dark")

  const navLinks = [
    { href: "#", label: "Home" },
    { href: "#announcement", label: "Announcements" },
    { href: "#services", label: "Services" },
    { href: "#about", label: "About" },
    { href: "#testimonials", label: "Testimonials" },
    { href: "#contact", label: "Contact" },
  ]

  const stats = [
    { number: "45+", label: "Years of Service", icon: Award },
    { number: "10K+", label: "Families Served", icon: Users },
    { number: "4.9", label: "Average Rating", icon: Star },
    { number: "24/7", label: "Support Available", icon: Shield },
  ]

  const testimonials = reviews.slice(0, 3).map((review) => ({
    quote: review.comment ?? "",
    name: review.client.full_name,
    rating: review.rating,
  }))

  const contactInfo = [
    {
      icon: Phone,
      title: "Phone",
      detail: "(032) 420-8689",
      sub: "Available 24/7",
    },
    {
      icon: Mail,
      title: "Email",
      detail: "info@stwilliamfunerals.com",
      sub: "We respond within 24 hours",
    },
    {
      icon: MapPin,
      title: "Location",
      detail: "Osmena avenue",
      sub: "Poblacion Dalaguete, Cebu",
    },
    {
      icon: Clock,
      title: "Office Hours",
      detail: "Mon-Fri: 9:00 AM - 5:00 PM",
      sub: "Emergency services 24/7",
    },
  ]

  return (
    <div id="home" className="min-h-screen bg-background">
      {/* Navigation */}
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
                    {getInitials(user?.client?.f_name, user?.client?.l_name)}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <div className="flex flex-col px-2 py-1.5">
                    <span className="truncate text-sm font-semibold">
                      {[user?.client?.f_name, user?.client?.l_name]
                        .filter(Boolean)
                        .join(" ") || "Client"}
                    </span>
                    <span className="truncate text-xs font-normal text-muted-foreground">
                      {user?.email}
                    </span>
                  </div>
                  <DropdownMenuSeparator />
                  <div className="flex items-start gap-2 px-2 py-2 text-xs leading-5 text-muted-foreground">
                    <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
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
                    <Download className="mr-2 h-4 w-4" />
                    Download App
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
            ) : user ? (
              <Button
                className="hidden md:inline-flex"
                variant={isScrolled ? "default" : "secondary"}
                size="default"
              >
                <Link
                  to={ROLE_ROUTES[user.active_role]}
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

            {/* Mobile sidebar toggle */}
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

        {/* Collapsible mobile action sidebar */}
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
                      {getInitials(user?.client?.f_name, user?.client?.l_name)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {[user?.client?.f_name, user?.client?.l_name]
                          .filter(Boolean)
                          .join(" ") || "Client"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user?.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 rounded-lg bg-muted p-3 text-xs leading-5 text-muted-foreground">
                    <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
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
                    <Download className="mr-2 h-4 w-4" />
                    Download App
                  </Button>

                  <Button
                    className="w-full"
                    onClick={handleLogout}
                    disabled={loggingOut}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    {loggingOut ? "Logging out…" : "Logout"}
                  </Button>
                </div>
              ) : (
                <Button className="w-full">
                  {user ? (
                    <Link
                      to={ROLE_ROUTES[user.active_role]}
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

      {/* Hero Section */}
      <section className="relative flex min-h-screen items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <LightRays
            raysOrigin="top-center"
            raysColor="#1a1a2e"
            raysSpeed={0.6}
            lightSpread={2.0}
            rayLength={3.0}
            pulsating={true}
            fadeDistance={1.5}
            saturation={0.8}
            followMouse={true}
            mouseInfluence={0.2}
            noiseAmount={0.15}
            distortion={0.08}
            lightMode={false}
          />
        </div>

        <div className="absolute inset-0 z-10 bg-gradient-to-b from-black/80 via-black/70 to-black/90"></div>

        <div className="relative z-20 container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-4xl"
          >
            <Badge
              variant="outline"
              className="mb-6 border-white/20 bg-white/5 text-white backdrop-blur-sm"
            >
              <Heart className="mr-2 h-4 w-4 fill-white/40 text-white/80" />
              SERVING WITH DIGNITY SINCE 1978
            </Badge>

            <h1 className="mb-6 text-4xl leading-tight font-bold text-white sm:text-5xl md:text-6xl lg:text-7xl">
              Honoring Lives,
              <span className="mt-1 block text-primary">
                Celebrating Memories
              </span>
            </h1>

            <p className="mb-8 max-w-2xl text-base leading-relaxed text-gray-200 sm:text-lg md:text-xl">
              Providing compassionate funeral services with dignity, respect,
              and personalized care for your loved ones in their time of need.
            </p>

            <div className="flex flex-wrap gap-4">
              <Button
                size="lg"
                className="shadow-lg transition-shadow duration-300 hover:shadow-xl"
              >
                Contact Us{" "}
                <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="shadow-lg transition-shadow duration-300 hover:shadow-xl"
              >
                Our Services
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      <AnnouncementsBanner limit={3} />

      {/* Quick Stats */}
      <section className="relative z-10 border-y bg-background/95 py-16 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <stat.icon className="mx-auto mb-2 h-8 w-8 text-primary" />
                <div className="text-2xl font-bold text-foreground sm:text-3xl md:text-4xl">
                  {stat.number}
                </div>
                <div className="text-sm text-muted-foreground sm:text-base">
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Service Packages — add scroll-mt so #services doesn't land under nav */}
      <div id="services" className="scroll-mt-20">
        <ServicePackageSection
          servicePackages={servicePackages}
          loading={servicesLoading}
          title="Compassionate Care for Every Need"
          subtitle="We offer comprehensive funeral services tailored to honor your loved ones' unique lives"
          badgeText="Our Services"
          limit={3}
          showViewAll
          viewAllHref="/services"
        />
      </div>

      {/* About Section — add scroll-mt */}
      <section id="about" className="scroll-mt-20 bg-background py-16 sm:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-8 md:gap-12 lg:flex-row">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="lg:w-1/2"
            >
              <div className="relative">
                <div className="overflow-hidden rounded-2xl shadow-2xl">
                  <img
                    src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQIFC_38d52HvTk0FiUd5KO05d_B3GJ_zZQXhqLcUbdYuQH_cK1Omk5crqE&s=10"
                    alt="St. William Funeral Homes"
                    className="h-[300px] w-full sm:h-[400px]"
                  />
                </div>
                <div className="absolute -right-4 -bottom-4 rounded-2xl bg-primary p-4 text-primary-foreground shadow-xl sm:-right-6 sm:-bottom-6 sm:p-6">
                  <div className="text-2xl font-bold sm:text-3xl">25+</div>
                  <div className="text-xs sm:text-sm">Years of Trust</div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="lg:w-1/2"
            >
              <Badge variant="secondary" className="mb-4">
                About Us
              </Badge>
              <h2 className="mb-4 text-3xl font-bold text-foreground sm:mb-6 sm:text-4xl md:text-5xl">
                Compassionate Care for Generations
              </h2>
              <p className="mb-6 text-base leading-relaxed text-muted-foreground sm:text-lg">
                At St. William Funeral Homes, we understand the profound loss of
                a loved one. For over four decades, we've been privileged to
                serve families in their time of need, providing comfort,
                guidance, and personalized services that celebrate unique lives.
              </p>
              <div className="mb-6 space-y-3 sm:mb-8 sm:space-y-4">
                {[
                  "Dedicated team of experienced funeral directors and support staff",
                  "Comprehensive services tailored to cultural and religious traditions",
                  "State-of-the-art facilities designed for comfort and reflection",
                ].map((text, index) => (
                  <div key={index} className="flex items-start">
                    <div className="mt-1.5 mr-3 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
                    <p className="text-sm text-muted-foreground sm:text-base">
                      {text}
                    </p>
                  </div>
                ))}
              </div>
              {/* <Button size="lg">Our History</Button> */}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Testimonials — add scroll-mt */}
      <section
        id="testimonials"
        className="scroll-mt-20 bg-muted/30 py-16 sm:py-20"
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-12 text-center sm:mb-16"
          >
            <Badge variant="secondary" className="mb-4">
              Testimonials
            </Badge>
            <h2 className="mb-4 text-3xl font-bold text-foreground sm:text-4xl md:text-5xl">
              Families Trust Us
            </h2>
            <p className="mx-auto max-w-2xl text-base text-muted-foreground sm:text-lg md:text-xl">
              Hear from families who entrusted us with honoring their loved ones
            </p>
          </motion.div>

          {testimonials.length > 0 && (
            <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((testimonial, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="h-full transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                    <CardContent className="pt-6">
                      <div className="mb-4 flex justify-center">
                        <div className="flex space-x-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={cn(
                                "h-4 w-4 sm:h-5 sm:w-5",
                                i < testimonial.rating
                                  ? "fill-yellow-400 text-yellow-400"
                                  : "text-gray-400"
                              )}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mb-4 text-center text-sm text-muted-foreground italic sm:mb-6 sm:text-base">
                        "{testimonial.quote}"
                      </p>
                      <Separator className="mb-4" />
                      <div className="text-center">
                        <p className="font-bold text-foreground">
                          {testimonial.name}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Contact Section — add scroll-mt so /#contact lands here correctly */}
      <section
        id="contact"
        className="scroll-mt-20 bg-background py-16 sm:py-20"
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-12 text-center sm:mb-16"
          >
            <Badge variant="secondary" className="mb-4">
              Contact Us
            </Badge>
            <h2 className="mb-4 text-3xl font-bold text-foreground sm:text-4xl md:text-5xl">
              We're Here to Help
            </h2>
            <p className="mx-auto max-w-2xl text-base text-muted-foreground sm:text-lg md:text-xl">
              Contact us 24/7 for immediate assistance or to arrange a
              consultation.
            </p>
          </motion.div>

          <div className="flex flex-col gap-8 md:gap-12 lg:flex-row">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="lg:w-1/2"
            >
              <div className="space-y-4 sm:space-y-6">
                {contactInfo.map((item, index) => (
                  <div key={index} className="flex items-start space-x-4">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:h-12 sm:w-12">
                      <item.icon className="h-5 w-5 text-primary sm:h-6 sm:w-6" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">
                        {item.title}
                      </p>
                      <p className="text-sm text-muted-foreground sm:text-base">
                        {item.detail}
                      </p>
                      <p className="text-xs text-muted-foreground sm:text-sm">
                        {item.sub}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="lg:w-1/2"
            >
              <Card>
                <CardHeader>
                  <CardTitle>Send Us a Message</CardTitle>
                  <CardDescription>
                    We'll get back to you as soon as possible
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form className="space-y-4" onSubmit={handleContactSubmit}>
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        placeholder="Your full name"
                        value={contactForm.name}
                        onChange={(e) =>
                          setContactForm((prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        disabled={contactSubmitting}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="your@email.com"
                        value={contactForm.email}
                        onChange={(e) =>
                          setContactForm((prev) => ({
                            ...prev,
                            email: e.target.value,
                          }))
                        }
                        disabled={contactSubmitting}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="(032) 420-8689"
                        value={contactForm.phone}
                        onChange={(e) =>
                          setContactForm((prev) => ({
                            ...prev,
                            phone: e.target.value,
                          }))
                        }
                        disabled={contactSubmitting}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="message">Message</Label>
                      <Textarea
                        id="message"
                        rows={4}
                        placeholder="Tell us how we can help..."
                        value={contactForm.message}
                        onChange={(e) =>
                          setContactForm((prev) => ({
                            ...prev,
                            message: e.target.value,
                          }))
                        }
                        disabled={contactSubmitting}
                      />
                    </div>
                    <Button
                      type="submit"
                      className="w-full"
                      size="lg"
                      disabled={contactSubmitting}
                    >
                      {contactSubmitting ? "Sending…" : "Send Message"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-secondary py-12 text-secondary-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="mb-4 flex items-center space-x-2">
                <Cross className="h-6 w-6 text-primary" />
                <span className="text-xl font-bold">St. William</span>
                <span className="text-sm text-muted-foreground">
                  Funeral Homes
                </span>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Serving families with dignity and compassion since 1978.
              </p>
            </div>

            <div>
              <h4 className="mb-4 text-lg font-bold">Quick Links</h4>
              <ul className="space-y-2">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-lg font-bold">Services</h4>
              <ul className="space-y-2">
                {servicePackages.map((service, index) => (
                  <li key={index} className="text-muted-foreground">
                    {service.name}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-lg font-bold">Emergency Support</h4>
              <p className="text-sm text-muted-foreground">Available 24/7</p>
              <p className="mt-2 text-xl font-bold text-primary">
                (032) 420-8689
              </p>
              <Button className="mt-4" variant="secondary">
                Call Now
              </Button>
            </div>
          </div>

          <Separator className="my-8" />
          <div className="text-center text-sm text-muted-foreground">
            <p>&copy; 2026 St. William Funeral Homes. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Index
