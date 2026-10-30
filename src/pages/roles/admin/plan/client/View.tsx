import { useState } from "react"
import {
  Link,
  useLoaderData,
  useNavigate,
  useRevalidator,
} from "react-router-dom"
import type { LoaderFunctionArgs } from "react-router-dom"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle,
  Download,
  Heart,
  Loader2,
  MapPin,
  Package,
  Pencil,
  RefreshCw,
  TrendingUp,
  User,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import type {
  Beneficiary,
  Client,
  ClientPackage,
  ClientPackageDetail,
} from "@/types/plan.type"
import {
  downloadPackageCertificate,
  fetchClientById,
  updateClientStatus,
} from "@/services/plan.service"
import { useAuth } from "@/contexts/AuthContext"
import EditClientModal from "@/components/plan/clients/EditClientModal"
import { formatPersonName } from "@/lib/string_helpers"

export const clientViewLoader = async ({ params }: LoaderFunctionArgs) => {
  if (!params.id) {
    throw new Response("Not Found", { status: 404 })
  }

  try {
    return await fetchClientById(params.id)
  } catch (error) {
    console.error("Failed to load client:", error)
    throw new Error("Failed to load client")
  }
}

type PackageStatus = ClientPackage["status"]

const STATUS_CONFIG: Record<
  PackageStatus,
  {
    label: string
    badgeVariant: "default" | "secondary" | "destructive" | "outline"
    cardClass: string
    progressClass: string
  }
> = {
  active: {
    label: "Active",
    badgeVariant: "default",
    cardClass:
      "border-green-300 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20",
    progressClass: "bg-green-500",
  },
  suspended: {
    label: "Suspended",
    badgeVariant: "destructive",
    cardClass:
      "border-amber-300 bg-amber-50/50 dark:border-amber-700 dark:bg-amber-950/20",
    progressClass: "bg-amber-500",
  },
  transferred: {
    label: "Transferred",
    badgeVariant: "outline",
    cardClass:
      "border-blue-300 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20",
    progressClass: "bg-blue-500",
  },
  ready_for_use: {
    label: "Ready for Use",
    badgeVariant: "default",
    cardClass:
      "border-emerald-300 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/20",
    progressClass: "bg-emerald-500",
  },
  subject_for_approval: {
    label: "Subject for Case Approval",
    badgeVariant: "outline",
    cardClass:
      "border-amber-300 bg-amber-50/50 dark:border-amber-700 dark:bg-amber-950/20",
    progressClass: "bg-emerald-500",
  },
  used: {
    label: "Used",
    badgeVariant: "secondary",
    cardClass:
      "border-slate-300 bg-slate-50/50 dark:border-slate-700 dark:bg-slate-950/20",
    progressClass: "bg-slate-500",
  },
}

const getStatusConfig = (status: string | undefined | null) => {
  const key = status?.toLowerCase() as PackageStatus
  return (
    STATUS_CONFIG[key] ?? {
      label: status ? status.replace(/_/g, " ") : "Unknown",
      badgeVariant: "secondary" as const,
      cardClass: "border-muted bg-muted/5",
      progressClass: "bg-muted-foreground",
    }
  )
}

const STATUS_STYLES: Record<
  string,
  { label: string; className: string; dot: string }
> = {
  active: {
    label: "Active",
    className:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-900",
    dot: "bg-emerald-500",
  },
  inactive: {
    label: "Inactive",
    className:
      "bg-zinc-50 text-zinc-600 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800",
    dot: "bg-zinc-400",
  },
  deceased: {
    label: "Deceased",
    className:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-400 dark:border-rose-900",
    dot: "bg-rose-500",
  },
}

const StatusBadge = ({ status }: { status: string }) => {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.inactive
  return (
    <span
      className={
        "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium " +
        s.className
      }
    >
      <span className={"h-1.5 w-1.5 rounded-full " + s.dot} />
      {s.label}
    </span>
  )
}

const getInitials = (f_name?: string | null, l_name?: string | null): string => {
  if (!f_name || !l_name) return "CL"
  return `${f_name.charAt(0)}${l_name.charAt(0)}`.toUpperCase()
}

const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return "N/A"
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return dateString
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  } catch {
    return dateString
  }
}

const formatCurrency = (amount: number | string | undefined): string => {
  if (!amount) return "₱0.00"
  const num =
    typeof amount === "string" ? parseFloat(amount.replace(/,/g, "")) : amount
  if (isNaN(num)) return "₱0.00"
  return `₱${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

const ViewClient = () => {
  const client = useLoaderData() as Client
  const { revalidate } = useRevalidator()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [isUpdating, setIsUpdating] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [downloadingCertificate, setDownloadingCertificate] = useState<
    string | number | null
  >(null)

  const prefix = user!.active_role === "admin" ? "/admin" : "/frontdesk"

  const fullName = formatPersonName(client) || "Unnamed Client"
  const isActive = client.status?.toLowerCase() === "active"
  const isDeceased = client.status?.toLowerCase() === "deceased"
  const isInactive = client.status?.toLowerCase() === "inactive"
  const statusLabel =
    client.status?.charAt(0).toUpperCase() + client.status?.slice(1) || "N/A"

  const packages = client.packages ?? []

  // Check if any package has status 'suspended'
  const hasInactivePackage = (): boolean =>
    packages.some((pkg) => pkg.status?.toLowerCase() === "suspended")

  // Only show deactivate if client is active AND has an inactive package
  const shouldShowDeactivateButton = (): boolean =>
    isActive && hasInactivePackage()

  const handleStatusToggle = async () => {
    try {
      setIsUpdating(true)
      const newStatus = isActive ? "inactive" : "active"
      await updateClientStatus(client.id, newStatus)

      toast.success(
        `Client "${fullName}" ${
          isActive ? "deactivated" : "reactivated"
        } successfully`
      )
      await revalidate()
    } catch (error) {
      toast.error(`Failed to ${isActive ? "deactivate" : "reactivate"} client`)
      console.error(error)
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDownloadCertificate = async (
    packageId: number,
    fileName: string
  ) => {
    setDownloadingCertificate(packageId)
    try {
      const blob = await downloadPackageCertificate(client.id, packageId)
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (error) {
      toast.error("Failed to download certificate")
      console.error(error)
    } finally {
      setDownloadingCertificate(null)
    }
  }

  const getPaymentPercentage = (detail: ClientPackageDetail): number => {
    if (detail.payment_progress !== undefined) {
      return detail.payment_progress
    }
    const totalAmount = Number(detail.total_amount) || 0
    const totalPaid =
      detail.payment_invoices?.reduce(
        (sum, inv) => sum + (Number(inv.amount_paid) || 0),
        0
      ) || 0
    if (totalAmount === 0) return 0
    return Math.round((totalPaid / totalAmount) * 100)
  }

  const getTotalPaid = (detail: ClientPackageDetail): number => {
    if (detail.total_paid !== undefined) {
      return detail.total_paid
    }
    return (
      detail.payment_invoices?.reduce(
        (sum, inv) => sum + (Number(inv.amount_paid) || 0),
        0
      ) || 0
    )
  }

  const getRemainingBalance = (detail: ClientPackageDetail): number => {
    if (detail.remaining_balance !== undefined) {
      return detail.remaining_balance
    }
    const totalAmount = Number(detail.total_amount) || 0
    const totalPaid =
      detail.payment_invoices?.reduce(
        (sum, inv) => sum + (Number(inv.amount_paid) || 0),
        0
      ) || 0
    return totalAmount - totalPaid
  }

  const getBeneficiary = (): Beneficiary | null => {
    for (const pkg of packages) {
      for (const detail of pkg.details ?? []) {
        if (detail.beneficiary) {
          return detail.beneficiary
        }
      }
    }
    return null
  }

  const beneficiary = getBeneficiary()
  const hasInactive = hasInactivePackage()
  const showDeactivate = shouldShowDeactivateButton()
  const inactivePackages = packages.filter(
    (pkg) => pkg.status?.toLowerCase() !== "active"
  )

  return (
    <div className="h-full overflow-y-auto">
      {/* ---------- Header ---------- */}
      <header className="border-b bg-muted/30 px-6 py-5">
        <div className="mx-auto max-w-6xl">
          <Link
            to={`${prefix}/clients`}
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Clients
          </Link>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar className="h-14 w-14 shrink-0">
                <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                  {getInitials(client.f_name, client.l_name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">
                  {fullName}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Badge
                    variant={isActive ? "default" : "destructive"}
                    className="text-xs"
                  >
                    {statusLabel}
                  </Badge>
                  <span className="text-xs capitalize text-muted-foreground">
                    {client.civil_status || "N/A"}
                  </span>
                  <span className="text-xs capitalize text-muted-foreground">
                    {client.sex || "N/A"}
                  </span>
                  {client.age !== undefined && (
                    <span className="text-xs text-muted-foreground">
                      {client.age} years old
                    </span>
                  )}
                  {hasInactive && isActive && (
                    <Badge
                      variant="destructive"
                      className="bg-amber-500 text-xs hover:bg-amber-600"
                    >
                      <AlertTriangle className="mr-1 h-3 w-3" />
                      Inactive Package
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:mt-1">
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => setEditOpen(true)}
              >
                <Pencil className="h-4 w-4" />
                Edit
              </Button>

              {isInactive ? (
                <Button
                  variant="default"
                  size="sm"
                  className="gap-2 bg-green-600 hover:bg-green-700"
                  onClick={handleStatusToggle}
                  disabled={isUpdating}
                >
                  {isUpdating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4" />
                      Reactivate
                    </>
                  )}
                </Button>
              ) : showDeactivate ? (
                <Button
                  variant="destructive"
                  size="sm"
                  className="gap-2 bg-red-600 hover:bg-red-700"
                  onClick={handleStatusToggle}
                  disabled={isUpdating}
                >
                  {isUpdating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Ban className="h-4 w-4" />
                      Deactivate
                    </>
                  )}
                </Button>
              ) : isDeceased ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() =>
                    navigate(`${prefix}/clients/${client.id}/packages`)
                  }
                  disabled={isUpdating}
                >
                  <RefreshCw className="h-4 w-4" />
                  Transfer Account
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 p-6">
        {/* Inactive Package Warning Banner */}
        {showDeactivate && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/30">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                  Inactive Package Detected
                </p>
                <p className="text-sm text-amber-700/70 dark:text-amber-400/70">
                  This client has {inactivePackages.length} inactive package(s).
                  You can deactivate their account until this is resolved.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="rounded-lg border bg-muted/20 p-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Package className="h-4 w-4" />
              <span className="text-xs font-medium">Total Packages</span>
            </div>
            <p className="mt-1 text-xl font-bold">{packages.length}</p>
          </div>
          <div className="rounded-lg border bg-muted/20 p-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Users className="h-4 w-4" />
              <span className="text-xs font-medium">Beneficiary</span>
            </div>
            <p className="mt-1 text-xl font-bold">{beneficiary ? 1 : 0}</p>
          </div>
          <div className="rounded-lg border bg-muted/20 p-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <CheckCircle className="h-4 w-4" />
              <span className="text-xs font-medium">Active Packages</span>
            </div>
            <p className="mt-1 text-xl font-bold">
              {packages.filter((p) => p.status === "active").length}
            </p>
          </div>
          <div className="rounded-lg border bg-muted/20 p-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <TrendingUp className="h-4 w-4" />
              <span className="text-xs font-medium">Status</span>
            </div>
            <Badge
              variant={isActive ? "default" : "secondary"}
              className="mt-1"
            >
              {isActive ? "Active" : statusLabel}
            </Badge>
          </div>
        </div>

        {/* Client Details */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <h4 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <User className="h-4 w-4" />
              Personal Information
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">Full Name</span>
                <span className="font-medium">{fullName}</span>
              </div>
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">Birthdate</span>
                <span className="font-medium">{formatDate(client.dob)}</span>
              </div>
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">Age</span>
                <span className="font-medium">
                  {client.age || "N/A"} years old
                </span>
              </div>
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">Sex</span>
                <span className="font-medium capitalize">
                  {client.sex || "N/A"}
                </span>
              </div>
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">Civil Status</span>
                <span className="font-medium capitalize">
                  {client.civil_status || "N/A"}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <MapPin className="h-4 w-4" />
              Contact Information
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">Address</span>
                <span className="text-right font-medium">
                  {client.address || "N/A"}
                </span>
              </div>
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">Contact Number</span>
                <span className="font-medium">
                  {client.contact_number || "N/A"}
                </span>
              </div>
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">Email</span>
                <span className="font-medium">{client.email || "N/A"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Beneficiary (single, optional) */}
        {beneficiary && (
          <div className="space-y-3">
            <h4 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Heart className="h-4 w-4" />
              Beneficiary
            </h4>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="relative rounded-lg border bg-muted/20 p-3">
                <div className="absolute right-2 top-2">
                  <StatusBadge status={beneficiary.status ?? "active"} />
                </div>

                <p
                  className="truncate pr-16 text-sm font-medium"
                  title={beneficiary.name}
                >
                  {beneficiary.name}
                </p>

                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                  <span className="truncate">
                    <span className="text-muted-foreground/70">
                      Relationship:
                    </span>{" "}
                    {beneficiary.beneficiary_relationship}
                  </span>
                  {beneficiary.age !== undefined && (
                    <span className="truncate">
                      <span className="text-muted-foreground/70">Age:</span>{" "}
                      {beneficiary.age}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Packages Section */}
        {packages.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Package className="h-4 w-4" />
                Packages ({packages.length})
              </h4>
              <Link to={`${prefix}/clients/${client.id}/packages`}>
                <Button
                  variant="default"
                  size="sm"
                  className="gap-2 bg-blue-600 hover:bg-blue-700"
                >
                  <Package className="h-3.5 w-3.5" />
                  Manage Packages
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {packages.map((pkg: ClientPackage, index: number) => {
                const detail = pkg.details?.[0]
                const paymentPercentage = detail
                  ? getPaymentPercentage(detail)
                  : 0
                const totalPaid = detail ? getTotalPaid(detail) : 0
                const remainingBalance = detail
                  ? getRemainingBalance(detail)
                  : 0

                const statusConfig = getStatusConfig(pkg.status)

                return (
                  <div
                    key={pkg.id || index}
                    className={`rounded-lg border p-4 transition-all ${statusConfig.cardClass}`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="truncate font-medium">
                            {pkg.service_package?.name || `Package ${index + 1}`}
                          </span>
                          <Badge
                            variant={statusConfig.badgeVariant}
                            className="shrink-0 text-xs"
                          >
                            {statusConfig.label}
                          </Badge>
                        </div>

                        {pkg.service_package?.description && (
                          <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                            {pkg.service_package.description}
                          </p>
                        )}

                        <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                          <span>Quantity: {pkg.quantity}</span>
                          {detail && (
                            <>
                              <span>
                                Payment Frequency:{" "}
                                {detail.payment_frequency?.replace(
                                  /_/g,
                                  " "
                                ) || "N/A"}
                              </span>
                              <span>
                                Service:{" "}
                                {detail.service_status?.replace(/_/g, " ") ||
                                  "N/A"}
                              </span>
                            </>
                          )}
                        </div>

                        {/* Inline beneficiary preview (single) */}
                        {detail?.beneficiary && (
                          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Heart className="h-3 w-3 shrink-0 text-rose-500" />
                            <span className="truncate">
                              Beneficiary:{" "}
                              <span className="font-medium text-foreground">
                                {detail.beneficiary.name}
                              </span>
                              {detail.beneficiary.beneficiary_relationship && (
                                <span className="text-muted-foreground">
                                  {" "}
                                  ({detail.beneficiary.beneficiary_relationship})
                                </span>
                              )}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-4">
                        {detail && (
                          <div className="text-right">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">
                                {paymentPercentage}% Paid
                              </span>
                              <div className="h-2 w-20 overflow-hidden rounded-full bg-muted">
                                <div
                                  className={`h-full transition-all ${statusConfig.progressClass}`}
                                  style={{
                                    width: `${Math.min(
                                      paymentPercentage,
                                      100
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>
                            <div className="mt-1 flex gap-2 text-xs">
                              <span className="text-green-600">
                                Paid: {formatCurrency(totalPaid)}
                              </span>
                              <span className="text-amber-600">
                                Remaining: {formatCurrency(remainingBalance)}
                              </span>
                            </div>

                            {detail.payment_status === "fully_paid" && (
                              <Button
                                size="sm"
                                variant="default"
                                className="mt-2 gap-2 bg-emerald-600 text-white hover:bg-emerald-700"
                                disabled={downloadingCertificate === pkg.id}
                                onClick={() =>
                                  handleDownloadCertificate(
                                    pkg.id,
                                    `certificate-${client.l_name}-${pkg.id}.pdf`
                                  )
                                }
                              >
                                {downloadingCertificate === pkg.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Download className="h-3.5 w-3.5" />
                                )}
                                Download Certificate
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          <span className="text-xs text-muted-foreground">
            {isActive
              ? "Client has access to all services"
              : "Client access is restricted"}
          </span>
          {showDeactivate && (
            <Badge
              variant="destructive"
              className="bg-amber-500 text-xs hover:bg-amber-600"
            >
              <AlertTriangle className="mr-1 h-3 w-3" />
              Action Required: Inactive Package
            </Badge>
          )}
        </div>
      </div>

      <EditClientModal
        open={editOpen}
        client={client}
        onClose={() => setEditOpen(false)}
        onSuccess={() => {
          setEditOpen(false)
          revalidate()
        }}
      />
    </div>
  )
}

export default ViewClient
