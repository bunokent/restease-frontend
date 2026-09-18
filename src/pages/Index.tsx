import React, { useState, useEffect } from "react"
import { Link } from "react-router-dom"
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
  Calendar,
  Star,
  Shield,
  Award,
  ArrowRight,
  Menu,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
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
import { LayoutDashboard } from "lucide-react"

const Index = () => {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { theme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const { user } = useAuth()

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

  const services = [
    {
      icon: Cross,
      title: "Traditional Funeral",
      description:
        "Complete funeral services including viewing, ceremony, and burial arrangements with professional guidance.",
      features: [
        "Planning & Coordination",
        "Casket Selection",
        "Viewing Service",
      ],
    },
    {
      icon: Heart,
      title: "Cremation Services",
      description:
        "Dignified cremation options with memorial services to celebrate your loved one's life and legacy.",
      features: ["Private Cremation", "Urn Selection", "Memorial Service"],
    },
    {
      icon: Calendar,
      title: "Pre-Planning",
      description:
        "Peace of mind through advanced funeral planning, ensuring your wishes are respected and financial concerns addressed.",
      features: ["Financial Planning", "Wish Documentation", "Family Support"],
    },
  ]

  const testimonials = [
    {
      quote:
        "The compassion and professionalism shown by St. William's staff during our difficult time was truly remarkable. They guided us through every step with grace.",
      name: "Maria Rodriguez",
      relation: "Daughter of deceased",
    },
    {
      quote:
        "St. William went above and beyond to create a beautiful memorial that truly captured my husband's spirit. We are forever grateful.",
      name: "Robert Thompson",
      relation: "Spouse of deceased",
    },
    {
      quote:
        "Their attention to detail and genuine care made a difficult process manageable. I highly recommend their services to any family.",
      name: "Jennifer Lee",
      relation: "Sister of deceased",
    },
  ]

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
    <div className="min-h-screen bg-background">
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

          <div className="flex items-center space-x-4">
            {user ? (
              <Button
                className="hidden md:inline-flex"
                variant={isScrolled ? "default" : "secondary"}
                size="default"
                asChild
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
                asChild
              >
                <Link
                  to="/auth/login"
                  className="inline-flex items-center gap-2 whitespace-nowrap"
                >
                  Login
                </Link>
              </Button>
            )}
          </div>
        </div>

        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="border-b bg-background/95 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-background/60 md:hidden"
          >
            <div className="container mx-auto space-y-3 px-4 py-4">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="block py-2 text-foreground hover:text-primary"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {link.label}
                </a>
              ))}
              <Button className="w-full" asChild>
                {user ? (
                  <Link
                    to={ROLE_ROUTES[user.active_role]}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Go to Dashboard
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
            </div>
          </motion.div>
        )}
      </nav>

      {/* Hero Section with LightRays */}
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

      {/* Services Section */}
      <section id="services" className="bg-muted/30 py-16 sm:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-12 text-center sm:mb-16"
          >
            <Badge variant="secondary" className="mb-4">
              Our Services
            </Badge>
            <h2 className="mb-4 text-3xl font-bold text-foreground sm:text-4xl md:text-5xl">
              Compassionate Care for Every Need
            </h2>
            <p className="mx-auto max-w-2xl text-base text-muted-foreground sm:text-lg md:text-xl">
              We offer comprehensive funeral services tailored to honor your
              loved ones' unique lives
            </p>
          </motion.div>

          <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="group h-full transition-all duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-xl">
                  <CardHeader>
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 transition-colors group-hover:bg-primary/20 sm:h-16 sm:w-16">
                      <service.icon className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                    </div>
                    <CardTitle className="text-xl sm:text-2xl">
                      {service.title}
                    </CardTitle>
                    <CardDescription className="text-sm sm:text-base">
                      {service.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {service.features.map((feature, idx) => (
                        <li
                          key={idx}
                          className="flex items-center text-sm text-muted-foreground sm:text-base"
                        >
                          <ChevronRight className="mr-2 h-4 w-4 flex-shrink-0 text-primary" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <Button variant="link" className="group mt-6 px-0">
                      Learn More{" "}
                      <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="bg-background py-16 sm:py-20">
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
                    src="https://images.unsplash.com/photo-1587574293340-e0011a4d3d7b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
                    alt="St. William Funeral Homes"
                    className="h-[300px] w-full object-cover sm:h-[400px]"
                  />
                </div>
                <div className="absolute -right-4 -bottom-4 rounded-2xl bg-primary p-4 text-primary-foreground shadow-xl sm:-right-6 sm:-bottom-6 sm:p-6">
                  <div className="text-2xl font-bold sm:text-3xl">45+</div>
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
              <Button size="lg">Our History</Button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="bg-muted/30 py-16 sm:py-20">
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
                            className="h-4 w-4 fill-yellow-400 text-yellow-400 sm:h-5 sm:w-5"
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
                      <p className="text-xs text-muted-foreground sm:text-sm">
                        {testimonial.relation}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="bg-background py-16 sm:py-20">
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
                  <form className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input id="name" placeholder="Your full name" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="your@email.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="(032) 420-8689"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="message">Message</Label>
                      <Textarea
                        id="message"
                        rows={4}
                        placeholder="Tell us how we can help..."
                      />
                    </div>
                    <Button type="submit" className="w-full" size="lg">
                      Send Message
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
                {services.map((service, index) => (
                  <li key={index} className="text-muted-foreground">
                    {service.title}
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
