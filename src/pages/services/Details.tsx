// pages/services/Details.tsx
import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import {
  ArrowLeft,
  ImageMinus,
  Package,
  Layers,
  Wallet,
  Check,
} from "lucide-react"
import { Link } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { fetchServicePackage } from "@/services/service-package.service"
import type { ServicePackage } from "@/types/plan.type"
import { getImageUrl } from "@/lib/utils"

const PAYMENT_LABELS: Record<string, string> = {
  monthly: "Monthly",
  one_time_payment: "One-Time Payment",
}

// Strip ₱, commas, and spaces so values like "150,000.00" parse correctly
const parsePrice = (value: string | number | null | undefined): number => {
  if (value === null || value === undefined) return 0
  if (typeof value === "number") return value
  const cleaned = String(value).replace(/[₱,\s]/g, "")
  const num = parseFloat(cleaned)
  return isNaN(num) ? 0 : num
}

const round2 = (value: number) => Math.round(value * 100) / 100

export default function ServicePackageDetails() {
  const { id } = useParams<{ id: string }>()
  const [servicePackage, setServicePackage] = useState<ServicePackage | null>(
    null
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetchServicePackage(id)
        setServicePackage(res?.data?.service_package ?? res?.data ?? null)
      } catch (err: unknown) {
        const axiosErr = err as { response?: { data?: { message?: string } } }
        setError(
          axiosErr.response?.data?.message ?? "Failed to load service package"
        )
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  const casket = servicePackage?.casket
  const imagePaths =
    casket?.image_paths ?? (casket?.image_path ? [casket.image_path] : [])
  const inclusions = servicePackage?.inclusions ?? []
  const frequencies = servicePackage?.available_payment_frequencies ?? []
  const isActive = servicePackage?.status === "active"

  const oneTimeDiscount = parsePrice(servicePackage?.one_time_payment_discount ?? 0)
  const hasOneTimeDiscount =
    !isNaN(oneTimeDiscount) &&
    oneTimeDiscount > 0 &&
    frequencies.includes("one_time_payment")
  const discountedPrice = hasOneTimeDiscount
    ? round2(Number(servicePackage.price) * (1 - oneTimeDiscount / 100))
    : null

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-2">
          <Package className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Loading service package...
          </p>
        </div>
      </div>
    )
  }

  if (error || !servicePackage) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
              <ImageMinus className="h-6 w-6 text-destructive" />
            </div>
            <h3 className="text-base font-semibold">
              {error ? "Something went wrong" : "Service package not found"}
            </h3>
            <p className="max-w-sm text-sm text-muted-foreground">
              {error || ""}
            </p>
            <Button variant="outline" onClick={() => {}}>
              <Link to="/services">Back to services</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-muted/20">
        <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Button
            variant="ghost"
            size="sm"
            className="mb-3 -ml-2 h-7 text-muted-foreground hover:text-foreground"
          >
            <Link to="/services">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back
            </Link>
          </Button>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {servicePackage.name}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {servicePackage.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="h-6 gap-1 px-2 text-[11px]">
                <span
                  className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
                    isActive ? "bg-emerald-500" : "bg-muted-foreground/60"
                  }`}
                />
                {isActive ? "Active" : "Inactive"}
              </Badge>
              {casket && (
                <Badge
                  variant="secondary"
                  className="h-6 gap-1 px-2 text-[11px]"
                >
                  <Layers className="h-3 w-3" /> {casket.type}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {/* Left: Casket images gallery */}
          <div className="space-y-6 lg:col-span-1">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="mb-4 text-sm font-semibold tracking-wider text-foreground uppercase">
                Casket Images
              </h2>
              {imagePaths.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {imagePaths.map((src, idx) => {
                    const url = getImageUrl(src)
                    return (
                      <div
                        key={idx}
                        className="relative aspect-square overflow-hidden rounded-lg border bg-muted"
                      >
                        {url ? (
                          <img
                            src={url}
                            alt={`Casket image ${idx + 1}`}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : null}
                        <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-sm font-medium text-white">
                          {idx + 1}
                        </span>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <Package className="mb-2 h-8 w-8" />
                  <p className="text-sm">
                    No images available for this casket.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right: Package details */}
          <div className="space-y-6 lg:col-span-2">
            {/* Price block */}
            <Card>
              <CardHeader>
                <div className="flex items-baseline justify-between">
                  <div>
                    <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                      Package Price
                    </p>
                    {hasOneTimeDiscount ? (
                      <>
                        <p className="mt-0.5 text-xl font-bold tracking-tight text-foreground line-through">
                          ₱{servicePackage.price}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                          One-Time Payment Price:
                        </p>
                        <p className="mt-0.5 text-2xl font-bold tracking-tight text-foreground">
                          ₱{discountedPrice!.toFixed(2)}
                        </p>
                        <p className="mt-1 text-[10px] font-semibold uppercase text-amber-700 dark:text-amber-400">
                          One-Time Payment Special Discount ({oneTimeDiscount.toFixed(1)}% off)
                        </p>
                      </>
                    ) : (
                      <p className="text-2xl font-bold tracking-tight text-foreground">
                        ₱{servicePackage.price}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                      Base Price
                    </p>
                    <p className="text-sm font-medium text-muted-foreground">
                      ₱{servicePackage.base_price}
                    </p>
                  </div>
                </div>
              </CardHeader>
            </Card>

            {/* Payment options */}
            {frequencies.length > 0 && (
              <Card>
                <CardHeader>
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Wallet className="h-4 w-4 text-primary" />
                    Payment Options
                  </h2>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {frequencies.map((freq) => (
                      <Badge
                        key={freq}
                        variant="secondary"
                        className="rounded-full px-3 py-1 text-xs"
                      >
                        {PAYMENT_LABELS[freq] ?? freq}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Casket info */}
            {casket && (
              <Card>
                <CardHeader>
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Layers className="h-4 w-4 text-primary" />
                    Casket
                  </h2>
                </CardHeader>
                <CardContent className="py-0">
                  <div className="rounded-lg border bg-muted/30 p-4">
                    <p className="text-sm font-medium text-foreground">
                      {casket.type}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {casket.color} · {casket.size}
                    </p>
                    {casket.price && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Casket price: ₱{casket.price}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Inclusions */}
            <Card>
              <CardHeader>
                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Check className="h-4 w-4 text-primary" />
                  What's Included
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-normal text-muted-foreground">
                    {inclusions.length}
                  </span>
                </h2>
              </CardHeader>
              <CardContent className="py-0">
                {inclusions.length > 0 ? (
                  <ul className="space-y-2 divide-y divide-muted/30">
                    {inclusions.map((inclusion) => (
                      <li
                        key={inclusion.id}
                        className="flex items-start gap-3 py-3"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground">
                            {inclusion.name}
                          </p>
                          {inclusion.description && (
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {inclusion.description}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    No inclusions listed for this package.
                  </p>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-end gap-2">
              <Button variant="ghost">
                <Link to="/services">Back to services</Link>
              </Button>
              <Button className="inline-flex items-center gap-2 whitespace-nowrap">
                <Link to={`/services/${servicePackage.id}/pre-register`}>Pre-register Now</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
