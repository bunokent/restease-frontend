// components/landing/ServicePackageSection.tsx
import { motion } from "framer-motion"
import { ChevronRight, ArrowRight, Package } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getImageUrl } from "@/lib/utils"
import type { ServicePackage } from "@/types/service-package.type"

interface ServicePackageSectionProps {
  servicePackages: ServicePackage[]
  loading?: boolean
  title?: string
  subtitle?: string
  badgeText?: string
  limit?: number
  showViewAll?: boolean
  viewAllHref?: string
  className?: string
  onEnquire?: (servicePackage: ServicePackage) => void
}

const ServicePackageSection: React.FC<ServicePackageSectionProps> = ({
  servicePackages,
  loading = false,
  title = "Compassionate Care for Every Need",
  subtitle = "We offer comprehensive funeral services tailored to honor your loved ones' unique lives",
  badgeText = "Our Services",
  limit,
  showViewAll = false,
  viewAllHref = "/services",
  className = "",
}) => {
  const navigate = useNavigate()

  const openDetails = (sp: ServicePackage) => {
    navigate(`/services/${sp.id}`)
  }

  const displayed = limit ? servicePackages.slice(0, limit) : servicePackages

  if (!loading && displayed.length === 0) return null

  return (
    <>
      <section
        id="services"
        className={`bg-muted/30 py-16 sm:py-20 ${className}`.trim()}
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-12 flex flex-col gap-6 sm:mb-16 sm:flex-row sm:items-end sm:justify-between"
          >
            <div className="text-center sm:text-left">
              {badgeText && (
                <Badge variant="secondary" className="mb-4">
                  {badgeText}
                </Badge>
              )}
              <h2 className="mb-4 text-3xl font-bold text-foreground sm:text-4xl md:text-5xl">
                {title}
              </h2>
              <p className="mx-auto max-w-2xl text-base text-muted-foreground sm:mx-0 sm:text-lg">
                {subtitle}
              </p>
            </div>

            {showViewAll && (
              <Button
                variant="outline"
                size="default"
                className="shrink-0 whitespace-nowrap"
              >
                <Link
                  to={viewAllHref}
                  className="inline-flex items-center gap-2 whitespace-nowrap"
                >
                  View All Packages
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
              </Button>
            )}
          </motion.div>

          {/* Grid */}
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(limit ?? 3)].map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <div className="mb-4 h-14 w-14 animate-pulse rounded-full bg-muted sm:h-16 sm:w-16" />
                    <div className="h-6 w-3/4 animate-pulse rounded bg-muted" />
                    <div className="mt-2 h-4 w-full animate-pulse rounded bg-muted" />
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
              {displayed.map((sp, index) => (
                <motion.div
                  key={sp.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card
                    onClick={() => openDetails(sp)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        openDetails(sp)
                      }
                    }}
                    className="group flex h-full cursor-pointer flex-col transition-all duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
                  >
                    <CardHeader>
                      <div className="mb-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-primary/10 transition-colors group-hover:bg-primary/20 sm:h-16 sm:w-16">
                        {sp.casket?.image_path ? (
                          <img
                            src={getImageUrl(sp.casket.image_path)}
                            alt={sp.casket.type}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Package className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                        )}
                      </div>

                      <CardTitle className="text-xl sm:text-2xl">
                        {sp.name}
                      </CardTitle>

                      <CardDescription className="line-clamp-3 text-sm sm:text-base">
                        {sp.description}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="mt-auto">
                      <div className="mb-4">
                        <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                          Starting at
                        </p>
                        {sp.one_time_payment_discount !== null &&
                        sp.one_time_payment_discount !== undefined &&
                        parseFloat(sp.one_time_payment_discount) > 0 &&
                        sp.available_payment_frequencies?.includes(
                          "one_time_payment",
                        ) ? (
                          <>
                            <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase line-through">
                              ₱{sp.price}
                            </p>
                            <p className="mt-0.5 text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                              ₱{(
                                parseFloat(sp.price) *
                                (1 -
                                  parseFloat(
                                    sp.one_time_payment_discount,
                                  ) /
                                    100)
                              ).toFixed(2)}
                            </p>
                            <p className="mt-1 text-[10px] font-semibold uppercase tracking-tighter text-amber-700 dark:text-amber-400">
                              One-Time Payment Special
                            </p>
                          </>
                        ) : (
                          <p className="text-2xl font-bold tracking-tight text-foreground">
                            ₱{sp.price}
                          </p>
                        )}
                      </div>

                      {sp.inclusions && sp.inclusions.length > 0 && (
                        <ul className="space-y-2">
                          {sp.inclusions.slice(0, 3).map((inclusion) => (
                            <li
                              key={inclusion.id}
                              className="flex items-start text-sm text-muted-foreground"
                            >
                              <ChevronRight className="mt-0.5 mr-2 h-4 w-4 flex-shrink-0 text-primary" />
                              <span className="line-clamp-1">
                                {inclusion.name}
                              </span>
                            </li>
                          ))}
                          {sp.inclusions.length > 3 && (
                            <li className="pl-6 text-xs text-muted-foreground">
                              +{sp.inclusions.length - 3} more inclusions
                            </li>
                          )}
                        </ul>
                      )}

                      <Button
                        variant="link"
                        className="group/btn mt-6 px-0"
                        onClick={(e) => {
                          // stop the card click from firing twice
                          e.stopPropagation()
                          openDetails(sp)
                        }}
                      >
                        Learn More{" "}
                        <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover/btn:translate-x-1" />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}

export default ServicePackageSection
