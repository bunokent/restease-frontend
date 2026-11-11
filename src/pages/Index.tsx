import { useState, useEffect } from "react"
import { useLocation } from "react-router-dom"
import AnnouncementsBanner from "@/components/announcements/AnnouncementsBanner"
import { useAuth } from "@/contexts/AuthContext"
import ServicePackageSection from "@/components/plan/service_packages/ServicePackageSection"
import { fetchServicePackages } from "@/services/service-package.service"
import { getReviews } from "@/services/review.service"
import { getCompany } from "@/services/company.service"
import type { Company } from "@/services/company.service"
import type { ServicePackage } from "@/types/plan.type"
import type { Review } from "@/types/review.type"
import { Cross } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

// Landing page sections
import { HeroSection } from "@/components/landing/HeroSection"
import { StatsSection } from "@/components/landing/StatsSection"
import { AboutSection } from "@/components/landing/AboutSection"
import { TestimonialsSection } from "@/components/landing/TestimonialsSection"
import { ContactSection } from "@/components/landing/ContactSection"

const Index = () => {
  const { loading: authLoading } = useAuth()
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [company, setCompany] = useState<Company | null>(null)
  const [servicesLoading, setServicesLoading] = useState(true)

  const location = useLocation()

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
        console.error("Failed to load services:", err)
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
      }
    }
    loadReviews()
  }, [])

  useEffect(() => {
    const loadCompany = async () => {
      try {
        const data = await getCompany()
        setCompany(data)
      } catch (err) {
        console.error("Failed to load company info:", err)
      }
    }
    loadCompany()
  }, [])

  const navLinks = [
    { href: "#", label: "Home" },
    { href: "#announcement", label: "Announcements" },
    { href: "#services", label: "Services" },
    { href: "#about", label: "About" },
    { href: "#testimonials", label: "Testimonials" },
    { href: "#contact", label: "Contact" },
  ]

  return (
    <div id="home" className="min-h-screen bg-background">
      {/* Navigation + Hero */}
      <HeroSection authLoading={authLoading} />

      {/* Announcements */}
      <AnnouncementsBanner limit={3} />

      {/* Stats */}
      <StatsSection />

      {/* Service Packages */}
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

      {/* About Section */}
      <AboutSection company={company} />

      {/* Testimonials */}
      <TestimonialsSection reviews={reviews} />

      {/* Contact Section */}
      <ContactSection company={company} />

      {/* Footer */}
      <footer className="bg-secondary py-12 text-secondary-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="mb-4 flex items-center space-x-2">
                <Cross className="h-6 w-6 text-primary" />
                <span className="text-xl font-bold">
                  {company?.company_name || "St. William"}
                </span>
                <span className="text-sm text-muted-foreground">
                  Funeral Homes
                </span>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {company?.mission ||
                  "Serving families with dignity and compassion since 1978."}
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
                {company?.emergency_support_number ||
                  company?.phone_number ||
                  "(032) 420-8689"}
              </p>
              <Button className="mt-4" variant="secondary">
                Call Now
              </Button>
            </div>
          </div>

          <Separator className="my-8" />
          <div className="text-center text-sm text-muted-foreground">
            <p>
              &copy; {new Date().getFullYear()}{" "}
              {company?.company_name || "St. William"}. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Index