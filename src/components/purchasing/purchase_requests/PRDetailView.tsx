import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  CalendarIcon,
  PackageIcon,
  ClockIcon,
  ShoppingCartIcon,
  PhoneIcon,
  HashIcon,
  UserIcon,
  FileTextIcon,
  HammerIcon,
  ImageOffIcon,
  ImageIcon,
  EyeIcon,
  EyeOffIcon,
} from "lucide-react"
import { format } from "date-fns"
import type { PurchaseRequestDetail } from "@/pages/roles/pc/purchase_requests/Details.tsx"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"

interface PRDetailViewProps {
  request: PurchaseRequestDetail
}

export function PRDetailView({ request }: PRDetailViewProps) {
  const { user } = useAuth()
  const roleSegment =
    user?.active_role === "property_custodian" ? "pc" : user?.active_role

  const [previewImage, setPreviewImage] = useState<{
    src: string
    label: string
  } | null>(null)
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({})
  // Per-item image previews stay hidden by default; each row (and the
  // "Show/Hide images" control) can reveal them on demand.
  const [visibleImages, setVisibleImages] = useState<Record<number, boolean>>({})

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM d, yyyy")
    } catch {
      return dateString
    }
  }

  const formatDateTime = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM d, yyyy · h:mm a")
    } catch {
      return dateString
    }
  }

  const formatQuantity = (value: string | number) => {
    const num = typeof value === "string" ? parseFloat(value) : value
    if (Number.isNaN(num)) return String(value)
    return num % 1 === 0 ? num.toFixed(0) : String(num)
  }

  const getStatusVariant = (status: string) => {
    const map: Record<
      string,
      "default" | "secondary" | "destructive" | "outline"
    > = {
      pending: "secondary",
      approved: "default",
      rejected: "destructive",
      declined: "destructive",
      completed: "default",
    }
    return map[status.toLowerCase()] || "outline"
  }

  const getItemStatusBadge = (status: string) => {
    const map: Record<
      string,
      "default" | "secondary" | "destructive" | "outline"
    > = {
      pending: "secondary",
      approved: "default",
      rejected: "destructive",
      declined: "destructive",
      received: "default",
    }
    return map[status.toLowerCase()] || "outline"
  }

  const getStatusAccent = (status: string) => {
    const map: Record<string, string> = {
      pending: "bg-primary",
      approved: "bg-primary",
      rejected: "bg-destructive",
      declined: "bg-destructive",
      completed: "bg-primary",
    }
    return map[status.toLowerCase()] || "bg-primary"
  }

  const totalItems = request.request_items.length
  const totalQuantity = request.request_items.reduce(
    (sum, item) => sum + parseFloat(item.quantity),
    0
  )

  const earliestNeededAt = request.request_items.reduce<string | null>(
    (earliest, item) => {
      if (!item.needed_at) return earliest
      if (!earliest) return item.needed_at
      return new Date(item.needed_at) < new Date(earliest)
        ? item.needed_at
        : earliest
    },
    null
  )

  const isPending = request.status.toLowerCase() === "pending"
  const accentColor = getStatusAccent(request.status)

  const sortedItems = [...request.request_items].sort((a, b) => {
    if (!a.needed_at) return 1
    if (!b.needed_at) return -1
    return new Date(a.needed_at).getTime() - new Date(b.needed_at).getTime()
  })

  const itemsWithImages = sortedItems.filter(
    (item) => item.image_path && item.image_url
  )
  const allImagesVisible =
    itemsWithImages.length > 0 &&
    itemsWithImages.every((item) => visibleImages[item.id])

  const toggleImage = (id: number) =>
    setVisibleImages((prev) => ({ ...prev, [id]: !prev[id] }))

  const toggleAllImages = () => {
    if (allImagesVisible) {
      setVisibleImages({})
      return
    }
    setVisibleImages(
      itemsWithImages.reduce<Record<number, boolean>>((acc, item) => {
        acc[item.id] = true
        return acc
      }, {})
    )
  }

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* Hero header */}
      <div className="relative mb-8 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
            accentColor
          )}
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge
                variant={getStatusVariant(request.status)}
                className="gap-1.5 rounded-full text-xs font-medium capitalize"
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full bg-current",
                    isPending && "animate-pulse"
                  )}
                />
                {request.status}
              </Badge>
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Purchase Request
              </p>
              <h1 className="mt-1 font-mono text-3xl font-semibold tracking-tight sm:text-4xl">
                {request.request_number}
              </h1>
            </div>

            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <CalendarIcon className="h-3.5 w-3.5" />
              Submitted {formatDateTime(request.created_at)}
            </p>
          </div>

          {isPending && (
            <Link
              to={`../convert-to-po?id=${request.id}`}
              relative="path"
              className="shrink-0"
            >
              <Button size="lg" className="cursor-pointer shadow-sm">
                <ShoppingCartIcon className="mr-2 h-4 w-4" />
                Convert to PO
              </Button>
            </Link>
          )}
        </div>

        {/* Stat strip */}
        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat label="Items" value={String(totalItems)} icon={PackageIcon} />
          <Stat
            label="Total Qty"
            value={formatQuantity(totalQuantity)}
            icon={HashIcon}
          />
          <Stat
            label="Created"
            value={formatDate(request.created_at)}
            icon={CalendarIcon}
          />
          <Stat
            label="Needed By"
            value={earliestNeededAt ? formatDate(earliestNeededAt) : "—"}
            icon={ClockIcon}
            accent={isPending}
          />
        </div>
      </div>

      {/* Split layout: sidebar + items table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        {/* Sidebar */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="space-y-4">
            <Card className="gap-0 overflow-hidden py-0">
              <div className={cn("h-1 w-full", accentColor)} />
              <CardContent className="p-5">
                <div className="mb-3 flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  <UserIcon className="h-3.5 w-3.5" />
                  Requested By
                </div>

                <div className="flex items-center gap-3">
                  <Avatar className="h-11 w-11 ring-2 ring-background">
                    <AvatarFallback className="bg-primary/10 text-sm font-medium text-primary">
                      {request.employee.f_name[0]}
                      {request.employee.l_name[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate leading-tight font-medium">
                      {request.employee.f_name} {request.employee.l_name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {request.emp_role}
                    </p>
                  </div>
                </div>

                <Separator className="my-4" />

                <div className="flex items-center gap-2 text-sm">
                  <PhoneIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">
                    {request.employee.contact_number || "No contact on file"}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="gap-0 bg-muted/30 py-0">
              <CardContent className="p-5">
                <div className="mb-3 flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  <FileTextIcon className="h-3.5 w-3.5" />
                  Summary
                </div>
                <dl className="space-y-2.5 text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted-foreground">Line items</dt>
                    <dd className="font-medium tabular-nums">{totalItems}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted-foreground">Total quantity</dt>
                    <dd className="font-medium tabular-nums">
                      {formatQuantity(totalQuantity)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted-foreground">Status</dt>
                    <dd className="font-medium capitalize">{request.status}</dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          </div>
        </aside>

        {/* Items table */}
        <main>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-tight">
              Requested Items
            </h2>
            <div className="flex items-center gap-3">
              <span className="hidden text-xs text-muted-foreground sm:inline">
                Sorted by needed date
              </span>
              {itemsWithImages.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  onClick={toggleAllImages}
                  aria-pressed={allImagesVisible}
                >
                  {allImagesVisible ? (
                    <EyeOffIcon className="h-3.5 w-3.5" />
                  ) : (
                    <EyeIcon className="h-3.5 w-3.5" />
                  )}
                  {allImagesVisible ? "Hide images" : "Show images"}
                </Button>
              )}
            </div>
          </div>

          <Card className="gap-0 overflow-hidden py-0">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead className="w-[28%]">Item</TableHead>
                      <TableHead className="w-[26%]">Description</TableHead>
                      <TableHead className="w-[10%] text-right">Qty</TableHead>
                      <TableHead className="w-[16%]">Needed By</TableHead>
                      <TableHead className="w-[20%]">Status</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {sortedItems.map((item) => {
                      const itemStatus = item.status?.toLowerCase() ?? "pending"
                      const isItemDeclined =
                        itemStatus === "declined" || itemStatus === "rejected"

                      const declineReason = isItemDeclined
                        ? item.declined_reason?.trim() || null
                        : null

                      // Only render the purpose line when a real reason exists.
                      const requestReason =
                        typeof item.reason === "string" &&
                        item.reason.trim().length > 0
                          ? item.reason.trim()
                          : null

                      const itemName =
                        item.item_detail?.item?.name || "Unnamed item"

                      // `image_path` is the source of truth; `image_url` can be a
                      // non-null storage URL even when no image was uploaded.
                      const imageSrc = item.image_path
                        ? item.image_url ?? null
                        : null

                      return (
                        <TableRow key={item.id}>
                          {/* Item + unit + purpose reason */}
                          <TableCell>
                            <div className="leading-tight font-medium">
                              {item.item_detail?.id && roleSegment ? (() => {
                                const isCasket = item.item_detail?.item?.type === "casket"
                                const casketId = (item.item_detail as any).casket_id || (item.item_detail as any).casket?.id
                                const href = isCasket && casketId
                                  ? `/${roleSegment}/inventory/caskets/${casketId}`
                                  : `/${roleSegment}/inventory/items/${item.item_detail.id}`
                                return (
                                  <Link
                                    to={href}
                                    className="hover:text-primary hover:underline"
                                  >
                                    {item.item_detail.item?.name || "Unnamed item"}
                                  </Link>
                                )
                              })() : (
                                item.item_detail?.item?.name || "Unnamed item"
                              )}
                            </div>
                            {item.item_detail?.item?.unit && (
                              <div className="mt-0.5 text-xs text-muted-foreground">
                                Unit: {item.item_detail.item.unit}
                              </div>
                            )}

                            {imageSrc && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => toggleImage(item.id)}
                                  className="mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                                  aria-expanded={!!visibleImages[item.id]}
                                >
                                  <ImageIcon className="h-3.5 w-3.5" />
                                  {visibleImages[item.id]
                                    ? "Hide image"
                                    : "Show image"}
                                </button>

                                {visibleImages[item.id] && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewImage({
                                        src: imageSrc,
                                        label: itemName,
                                      })
                                    }
                                    className="mt-2 block h-24 w-36 cursor-pointer overflow-hidden rounded-md border bg-muted transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    aria-label={`View image for ${itemName}`}
                                  >
                                    {brokenImages[item.id] ? (
                                      <span className="flex h-full w-full items-center justify-center text-muted-foreground">
                                        <ImageOffIcon className="h-4 w-4" />
                                      </span>
                                    ) : (
                                      <img
                                        src={imageSrc}
                                        alt={itemName}
                                        loading="lazy"
                                        decoding="async"
                                        className="h-full w-full object-cover"
                                        onError={() =>
                                          setBrokenImages((prev) => ({
                                            ...prev,
                                            [item.id]: true,
                                          }))
                                        }
                                      />
                                    )}
                                  </button>
                                )}
                              </>
                            )}

                            {item.job_order && (
                              <div className="mt-1.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 rounded-md bg-muted/50 px-2 py-1 text-[11px]">
                                <HammerIcon className="h-3 w-3 shrink-0 text-muted-foreground" />
                                <span className="font-medium text-foreground/80">
                                  Job Order:
                                </span>
                                <span className="font-medium">
                                  {item.job_order.serial_num ??
                                    `#${item.job_order.id}`}
                                </span>
                                {item.job_order.casket_name && (
                                  <span className="text-muted-foreground">
                                    · {item.job_order.casket_name}
                                  </span>
                                )}
                              </div>
                            )}

                            {requestReason && (
                              <div className="mt-1.5 text-xs leading-snug">
                                <span className="font-medium text-foreground/80">
                                  Reason:
                                </span>{" "}
                                <span className="text-muted-foreground">
                                  {requestReason}
                                </span>
                              </div>
                            )}
                          </TableCell>

                          <TableCell className="align-top">
                            <span className="text-sm text-muted-foreground">
                              {item.item_detail?.description || "—"}
                            </span>
                          </TableCell>

                          <TableCell className="text-right align-top font-mono tabular-nums">
                            {formatQuantity(item.quantity)}
                          </TableCell>

                          <TableCell className="align-top">
                            <div className="flex items-center gap-1.5 text-sm">
                              <ClockIcon className="h-3.5 w-3.5 text-muted-foreground" />
                              {formatDate(item.needed_at)}
                            </div>
                          </TableCell>

                          <TableCell className="align-top">
                            <div className="flex flex-col items-start gap-1.5">
                              <Badge
                                variant={getItemStatusBadge(item.status)}
                                className="capitalize"
                              >
                                {item.status}
                              </Badge>

                              {isItemDeclined && declineReason && (
                                <div
                                  className="w-full max-w-[200px] rounded-md border border-destructive/30 bg-destructive/5 px-2 py-1"
                                  title={declineReason}
                                >
                                  <p className="line-clamp-2 text-left text-[10px] leading-snug break-words text-destructive">
                                    {declineReason}
                                  </p>
                                </div>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}

                    {sortedItems.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="h-32 text-center text-muted-foreground"
                        >
                          No items in this request.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>

      {/* Item image preview */}
      <Dialog
        open={previewImage !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewImage(null)
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{previewImage?.label ?? "Item image"}</DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-auto rounded-md border bg-muted/20">
            {previewImage && (
              <img
                src={previewImage.src}
                alt={previewImage.label}
                className="mx-auto max-h-[70vh] w-auto object-contain"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
  accent = false,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  accent?: boolean
}) {
  return (
    <div className="bg-background p-4">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p
        className={cn(
          "truncate text-sm font-semibold",
          accent && "text-primary"
        )}
      >
        {value}
      </p>
    </div>
  )
}
