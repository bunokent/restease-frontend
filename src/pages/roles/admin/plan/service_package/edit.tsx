// pages/roles/admin/plan/service_package/Edit.tsx
import { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { ArrowLeft, Save, X, AlertCircle, Package } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import CasketSelect from "@/components/plan/service_packages/CasketSelect"
import { getImageUrl } from "@/lib/utils"
import {
  fetchServicePackage,
  fetchCaskets,
  fetchInclusions,
  updateServicePackage,
} from "@/services/service-package.service"
import type {
  ServicePackage,
  Casket,
  Inclusion,
  PaymentFrequency,
  UpdateServicePackageRequest,
} from "@/types/service-package.type"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"

/* ─────────────────────────────────────────────
   Helpers
   ───────────────────────────────────────────── */

// Normalize API payment frequency to the UI value
const normalizeFrequency = (freq: string): PaymentFrequency => {
  return freq === "one_time_payment"
    ? "one_time_payment"
    : (freq as PaymentFrequency)
}

// Normalize UI value back to what the API expects
const denormalizeFrequency = (freq: PaymentFrequency): string => {
  return freq === "one_time_payment" ? "one_time_payment" : freq
}

// Strip ₱, commas, and spaces so values like "150,000.00" parse correctly
const parsePrice = (value: string | number | null | undefined): number => {
  if (value === null || value === undefined) return 0
  if (typeof value === "number") return value
  const cleaned = String(value).replace(/[₱,\s]/g, "")
  const num = parseFloat(cleaned)
  return isNaN(num) ? 0 : num
}

const PAYMENT_OPTIONS: { value: PaymentFrequency; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "one_time_payment", label: "One-time" },
]

/* ─────────────────────────────────────────────
   Skeleton
   ───────────────────────────────────────────── */

const EditSkeleton = () => (
  <div className="container mx-auto p-4 sm:p-6 lg:p-8">
    <Skeleton className="mb-6 h-9 w-40" />
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
      <Skeleton className="h-96 w-full rounded-xl" />
    </div>
  </div>
)

/* ─────────────────────────────────────────────
   Page
   ───────────────────────────────────────────── */

const ServicePackageEdit = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()

  // The page is shared by admin and frontdesk — links stay within the
  // active role's area so neither role gets bounced to a 404.
  const prefix = user?.active_role === "admin" ? "/admin" : "/frontdesk"

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)

  const [caskets, setCaskets] = useState<Casket[]>([])
  const [inclusions, setInclusions] = useState<Inclusion[]>([])

  // Form state
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [casketId, setCasketId] = useState<number | null>(null)
  const [status, setStatus] = useState<"active" | "inactive">("active")
  const [basePrice, setBasePrice] = useState("")
  const [discount, setDiscount] = useState("0")
  const [oneTimePaymentDiscount, setOneTimePaymentDiscount] = useState("")
  const [frequencies, setFrequencies] = useState<PaymentFrequency[]>([])
  const [inclusionIds, setInclusionIds] = useState<number[]>([])

  /* ─────────── Load ─────────── */
  useEffect(() => {
    if (!id) return
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const [pkgRes, casketsRes, inclusionsRes] = await Promise.all([
          fetchServicePackage(id),
          fetchCaskets(),
          fetchInclusions(),
        ])

        const pkg: ServicePackage = pkgRes?.data
        if (!pkg) {
          setNotFound(true)
          return
        }

        setName(pkg.name ?? "")
        setDescription(pkg.description ?? "")
        setCasketId(pkg.casket_id ?? null)
        setStatus(pkg.status ?? "active")

        // Reverse the stored base price (casket price + input) so the field
        // shows the original inputted base price. Use the loaded casket
        // relationship (pkg.casket) rather than the caskets list, since the
        // caskets endpoint is paginated and may not include the package's
        // casket on the first page.
        const casketPrice = pkg.casket?.price ?? 0
        const storedBasePrice = parsePrice(pkg.base_price)
        const storedPrice = parsePrice(pkg.price)
        setBasePrice(String(Math.max(0, storedBasePrice - casketPrice)))

        // Reverse the discount from the final price:
        // price = base_price * (1 - discount/100)
        const discountPercent =
          storedBasePrice > 0
            ? Math.max(0, (1 - storedPrice / storedBasePrice) * 100)
            : 0
        setDiscount(String(Math.round(discountPercent * 100) / 100))

        // One-time payment special discount (nullable).
        setOneTimePaymentDiscount(
          pkg.one_time_payment_discount !== null &&
          pkg.one_time_payment_discount !== undefined
            ? String(pkg.one_time_payment_discount)
            : ""
        )

        // Fix: normalize one_time_payment → one_time
        setFrequencies(
          (pkg.available_payment_frequencies ?? []).map(normalizeFrequency)
        )

        setInclusionIds(pkg.inclusions?.map((i) => i.id) ?? [])

        setCaskets(casketsRes?.data ?? [])
        setInclusions(inclusionsRes?.data?.inclusions ?? [])
      } catch (err: any) {
        setError(
          err.response?.data?.message ?? "Failed to load service package"
        )
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  /* ─────────── Toggle helpers ─────────── */
  const toggleFrequency = (freq: PaymentFrequency) => {
    setFrequencies((prev) =>
      prev.includes(freq) ? prev.filter((f) => f !== freq) : [...prev, freq]
    )
  }

  const toggleInclusion = (incId: number) => {
    setInclusionIds((prev) =>
      prev.includes(incId) ? prev.filter((i) => i !== incId) : [...prev, incId]
    )
  }

  /* ─────────── Submit ─────────── */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    setSaving(true)
    setError(null)

    const basePriceNum = Number(basePrice) || 0
    const discountNum = Number(discount) || 0
    const selectedCasket = caskets.find((c) => c.id === casketId)
    const casketPrice = selectedCasket?.price ?? 0

    // base_price = casket price + inputted base price
    const storedBasePrice = casketPrice + basePriceNum
    // price = base_price - discount(percent) → final price after discount
    const price = storedBasePrice * (1 - discountNum / 100)

    const payload: UpdateServicePackageRequest = {
      name: name.trim(),
      description: description.trim(),
      casket_id: casketId ?? undefined,
      status,
      price,
      base_price: storedBasePrice,
      discount: discountNum,
      one_time_payment_discount:
        oneTimePaymentDiscount === "" ? null : Number(oneTimePaymentDiscount),
      // Fix: convert one_time → one_time_payment before sending
      available_payment_frequencies: frequencies.map(
        denormalizeFrequency
      ) as PaymentFrequency[],
      inclusion_ids: inclusionIds,
    }

    try {
      await updateServicePackage(id, payload)
      navigate(`${prefix}/service-packages/${id}`)
    } catch (err: any) {
      setError(
        err.response?.data?.message ?? "Failed to update service package"
      )
    } finally {
      setSaving(false)
    }
  }

  /* ─────────── Render ─────────── */
  if (loading) return <EditSkeleton />

  if (notFound) {
    return (
      <div className="container mx-auto p-4 sm:p-6 lg:p-8">
        <Button
          variant="ghost"
          onClick={() => navigate(`${prefix}/service-packages`)}
          className="mb-4 gap-2"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Card>
          <CardContent className="py-16 text-center">
            <AlertCircle className="mx-auto h-10 w-10 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">Package not found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              The package you're trying to edit doesn't exist.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(`${prefix}/service-packages/${id}`)}
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Edit Service Package
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Update the package details below
            </p>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left column */}
          <div className="space-y-6 lg:col-span-2">
            {/* Basic info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Basic Information</CardTitle>
                <CardDescription>
                  Name and description shown to customers
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Package Name</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Standard Memorial Package"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what this package includes..."
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={status}
                    onValueChange={(v) => setStatus(v as "active" | "inactive")}
                  >
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Casket */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Casket</CardTitle>
                <CardDescription>
                  Select the casket bundled with this package
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CasketSelect
                  caskets={caskets}
                  value={casketId}
                  onChange={(id) => setCasketId(id)}
                />

                {/* Selected casket images */}
                {casketId && caskets.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <Label>Casket Images</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {(() => {
                        const selectedCasket = caskets.find(
                          (c) => c.id === casketId
                        )
                        const imagePaths: string[] = []
                        if (selectedCasket?.image_paths?.length) {
                          imagePaths.push(...selectedCasket.image_paths)
                        } else if (selectedCasket?.image_path) {
                          imagePaths.push(selectedCasket.image_path)
                        }
                        if (!selectedCasket || imagePaths.length === 0) {
                          return (
                            <div className="col-span-2 flex h-32 items-center justify-center rounded-lg border border-dashed bg-muted/50">
                              <Package className="h-6 w-6 text-muted-foreground" />
                              <span className="ml-2 text-xs text-muted-foreground">
                                No images available
                              </span>
                            </div>
                          )
                        }
                        return imagePaths.map((src, i) => {
                          const url = getImageUrl(src)
                          return (
                            <div
                              key={i}
                              className="relative aspect-square overflow-hidden rounded-lg border bg-muted"
                            >
                              {url ? (
                                <img
                                  src={url}
                                  alt={`Casket image ${i + 1}`}
                                  className="h-full w-full object-cover"
                                  loading="lazy"
                                />
                              ) : null}
                              <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-sm font-medium text-white">
                                {i + 1}
                              </span>
                            </div>
                          )
                        })
                      })()}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Pricing */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Pricing</CardTitle>
                <CardDescription>
                  base_price = casket price + inputted base price. Final package
                  price = base_price − discount (%).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="basePrice">Base Price (₱)</Label>
                  <p className="text-xs text-muted-foreground">
                    The actual base price of the service package is calculated
                    using the casket price plus the inputted base price.
                  </p>
                  <Input
                    id="basePrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value)}
                    placeholder="0.00"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="discount">Discount (%)</Label>
                  <p className="text-xs text-muted-foreground">
                    Percentage taken off the actual base price to get the final
                    package price.
                  </p>
                  <Input
                    id="discount"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    placeholder="0"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="oneTimePaymentDiscount">
                    One-Time Payment Discount (%)
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Extra discount applied only when the customer pays via{" "}
                    <b>one-time payment</b>. Leave empty for none.
                  </p>
                  <Input
                    id="oneTimePaymentDiscount"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={oneTimePaymentDiscount}
                    onChange={(e) => setOneTimePaymentDiscount(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Inclusions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Inclusions</CardTitle>
                <CardDescription>
                  Select the services bundled with this package
                </CardDescription>
              </CardHeader>
              <CardContent>
                {inclusions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No inclusions available.
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {inclusions.map((inc) => {
                      const checked = inclusionIds.includes(inc.id)
                      return (
                        <label
                          key={inc.id}
                          className={cn(
                            "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                            checked
                              ? "border-primary/40 bg-primary/5"
                              : "border-border hover:bg-muted/50"
                          )}
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => toggleInclusion(inc.id)}
                            className="mt-0.5"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium">{inc.name}</p>
                            {inc.description && (
                              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                {inc.description}
                              </p>
                            )}
                          </div>
                        </label>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            {/* Payment frequencies */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Payment Frequencies</CardTitle>
                <CardDescription>
                  How customers can pay for this package
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {PAYMENT_OPTIONS.map((opt) => {
                  const checked = frequencies.includes(opt.value)
                  return (
                    <label
                      key={opt.value}
                      className="flex cursor-pointer items-center gap-3 rounded-md border p-3 transition-colors hover:bg-muted/50"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleFrequency(opt.value)}
                      />
                      <span className="text-sm font-medium">{opt.label}</span>
                    </label>
                  )
                })}

                {frequencies.length > 0 && (
                  <>
                    <Separator />
                    <div className="flex flex-wrap gap-1.5">
                      {frequencies.map((f) => (
                        <Badge
                          key={f}
                          variant="secondary"
                          className="text-[11px]"
                        >
                          {PAYMENT_OPTIONS.find((o) => o.value === f)?.label ??
                            f}
                        </Badge>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardContent className="space-y-2 pt-6">
                <Button
                  type="submit"
                  className="w-full gap-2"
                  disabled={saving}
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => navigate(`${prefix}/service-packages/${id}`)}
                  disabled={saving}
                >
                  <X className="h-4 w-4" />
                  Cancel
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  )
}

export default ServicePackageEdit
