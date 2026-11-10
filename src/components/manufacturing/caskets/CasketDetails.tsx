import { useState } from "react"
import { useLoaderData, Link, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { 
  History, 
  RefreshCw, 
  ArrowUp, 
  ArrowDown, 
  Link2, 
  Boxes, 
  Hash, 
  Palette, 
  Ruler, 
  Truck, 
  RotateCcw, 
  ArrowLeft,
  Pencil, // ✅ Added Edit Icon
  Image as ImageIcon, // ✅ Added Image Icon
  Maximize2 // ✅ Added full-view icon
} from "lucide-react"
import type { Casket } from "@/types/inventory.type"
import { format } from "date-fns"
import { useAuth } from "@/contexts/AuthContext"
import { cn } from "@/lib/utils"
import { fetchCasket } from "@/services/manufacturing.service"

// ✅ SHARED MODALS FROM INVENTORY
import { AdjustCasketInventoryDialog } from "@/components/inventory/caskets/AdjustCasketInventoryDialog"
import { LinkCasketToItemDialog } from "@/components/inventory/caskets/LinkCasketToItemDialog"
import { UpdateItemInventory } from "@/components/inventory/items/UpdateItemInventory"
import { EditCasketDialog } from "@/components/manufacturing/caskets/EditCasketDialog" // ✅ Import Edit Dialog
import { ImageLightbox } from "@/components/ui/imageLightbox"

// ✅ Helper to generate the image URL
const getImageUrl = (path: string | null | undefined) => {
  if (!path) return null
  const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:8000"
  return `${backendUrl}/storage/${path}`
}

// ✅ DEDICATED LOADER FOR THIS PAGE (Place this in your routes file!)
export async function casketDetailsLoader({ params }: any) {
  const id = params.id || params.casketId
  if (!id) return null
  try {
    const casket = await fetchCasket(Number(id))
    return { casket }
  } catch (error) {
    console.error("Failed to load casket details:", error)
    return null
  }
}

export function CasketDetails() {
  const loaderData = useLoaderData() as any
  const navigate = useNavigate()
  
  const casket: Casket = loaderData?.casket || loaderData?.data || loaderData

  const [openAdjust, setOpenAdjust] = useState(false)
  const [openLink, setOpenLink] = useState(false)
  const [openUpdateLink, setOpenUpdateLink] = useState(false)
  const [openEdit, setOpenEdit] = useState(false) // ✅ State for Edit
  const [activeImage, setActiveImage] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  // Track image URLs that failed to load (e.g. missing storage symlink / 404)
  const [failedImageUrls, setFailedImageUrls] = useState<Set<string>>(new Set())

  if (!casket || !casket.id) {
    return (
      <div className="p-10 text-center">
        <h2 className="text-xl font-bold">Casket not found</h2>
        <p className="text-muted-foreground mb-4">The loader did not return any data.</p>
        <Button onClick={() => navigate("/admin/caskets")}>Return to Caskets</Button>
      </div>
    )
  }

  const inventoryLogs = casket?.casket_inventory_logs
  const logs = Array.isArray(inventoryLogs) ? inventoryLogs : inventoryLogs?.data ?? []
  const { user } = useAuth()
  const rolePath = user?.active_role === "property_custodian" ? "pc" : user?.active_role

  const filteredLogs = logs.filter((log) => ["adjustment", "delivery", "return"].includes(log.type?.toLowerCase() || ""))
  const sortedLogs = [...filteredLogs].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

  const getTypeBadgeVariant = (type: string) => {
    switch (type?.toLowerCase()) {
      case "adjustment": return "secondary"
      case "delivery": return "default"
      case "return": return "secondary"
      default: return "outline"
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case "adjustment": return <RefreshCw className="h-4 w-4" />
      case "delivery": return <Truck className="h-4 w-4" />
      case "return": return <RotateCcw className="h-4 w-4" />
      default: return <History className="h-4 w-4" />
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type?.toLowerCase()) {
      case "adjustment": return "Stock Adjustment"
      case "delivery": return "Delivery"
      case "return": return "Return"
      default: return type || "N/A"
    }
  }

  const getChangeColor = (change: number) => change > 0 ? "text-green-600" : change < 0 ? "text-red-600" : "text-muted-foreground"
  const getChangeIcon = (change: number) => change > 0 ? <ArrowUp className="h-4 w-4" /> : change < 0 ? <ArrowDown className="h-4 w-4" /> : null
  const formatDate = (date: string) => { try { return format(new Date(date), "MMM d, yyyy h:mm a") } catch { return date } }
  const formatCurrency = (value: number) => new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(value)

  const totalAdjustments = sortedLogs.filter((log) => log.type?.toLowerCase() === "adjustment").reduce((sum, log) => sum + Number(log.quantity_change), 0)
  const totalDeliveries = sortedLogs.filter((log) => log.type?.toLowerCase() === "delivery").reduce((sum, log) => sum + Number(log.quantity_change), 0)
  const totalReturns = sortedLogs.filter((log) => log.type?.toLowerCase() === "return").reduce((sum, log) => sum + Number(log.quantity_change), 0)
  const displayName = casket?.type ? casket.type.charAt(0).toUpperCase() + casket.type.slice(1) : "N/A"

  const imagePaths = casket?.image_paths?.length
    ? casket.image_paths
    : casket?.image_path
      ? [casket.image_path]
      : []
  const imageUrls = imagePaths
    .map((path) => getImageUrl(path))
    .filter((url): url is string => Boolean(url))
  const imageUrl = imageUrls[activeImage] ?? imageUrls[0]

  return (
    <div className="space-y-6 p-5">
      <div>
        <Button variant="outline" onClick={() => navigate("/admin/caskets")} className="cursor-pointer">
          <ArrowLeft className="mr-2 h-4 w-4" /> Return
        </Button>
      </div>

      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            
            {/* ✅ IMAGE SPACE - Matches Inventory */}
            <div className="flex shrink-0 flex-col gap-2">
              <button
                type="button"
                onClick={() => imageUrl && setLightboxOpen(true)}
                disabled={!imageUrl}
                aria-label={imageUrl ? "View full image" : "No image available"}
                className={cn(
                  "group relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-xl border bg-muted shadow-sm sm:h-40 sm:w-40",
                  imageUrl ? "cursor-zoom-in" : "cursor-default"
                )}
              >
                {imageUrl ? (
                  <>
                    {!failedImageUrls.has(imageUrl) ? (
                      <img 
                        src={imageUrl} 
                        alt={displayName} 
                        onError={(e) => {
                          setFailedImageUrls((prev) => new Set(prev).add(imageUrl))
                          e.target.style.display = "none"
                        }}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-muted-foreground/50 h-full w-full">
                        <ImageIcon className="h-8 w-8 mb-1 opacity-50" />
                        <span className="text-[10px] uppercase font-medium opacity-50">Image failed to load</span>
                      </div>
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-opacity group-hover:bg-black/30 group-hover:opacity-100">
                      <Maximize2 className="h-6 w-6 text-white" />
                    </span>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center text-muted-foreground/50">
                    <ImageIcon className="h-8 w-8 mb-1" />
                    <span className="text-[10px] uppercase font-medium">No Image</span>
                  </div>
                )}
              </button>

              {/* ✅ Thumbnails for up to 5 uploaded images */}
              {imagePaths.length > 1 && (
                <div className="flex w-32 flex-wrap gap-1.5 sm:w-40">
                  {imagePaths.map((path, index) => (
                    <button
                      key={`${path}-${index}`}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      className={cn(
                        "h-9 w-9 cursor-pointer overflow-hidden rounded-md border transition",
                        activeImage === index
                          ? "ring-2 ring-primary ring-offset-1 ring-offset-background"
                          : "opacity-70 hover:opacity-100"
                      )}
                      aria-label={`View image ${index + 1}`}
                    >
                      <img
                        src={getImageUrl(path) ?? ""}
                        alt={`${displayName} ${index + 1}`}
                        onError={(e) => {
                          const url = getImageUrl(path)
                          if (url) setFailedImageUrls((prev) => new Set(prev).add(url))
                          e.target.style.display = "none"
                        }}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">Casket Inventory</p>
                <h1 className="mt-1 font-mono text-3xl font-semibold tracking-tight sm:text-4xl">{displayName}</h1>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {casket?.color && <Badge variant="outline" className="gap-1.5 rounded-full capitalize"><Palette className="h-3 w-3" />{casket.color}</Badge>}
                {casket?.size && <Badge variant="secondary" className="gap-1.5 rounded-full capitalize"><Ruler className="h-3 w-3" />{casket.size}</Badge>}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {/* ✅ EDIT BUTTON */}
            <Button
              type="button"
              variant="outline"
              className="relative w-full sm:w-auto"
              onClick={() => setOpenEdit(true)}
              disabled={!casket}
            >
              <Pencil className="mr-2 h-4 w-4" />
              Edit Casket
            </Button>

            <Button type="button" variant="outline" className="relative w-full sm:w-auto" onClick={() => setOpenAdjust(true)} disabled={!casket}><RefreshCw className="mr-2 h-4 w-4" /> Adjust Stock</Button>
            {casket?.item_detail?.id ? (
              <Button type="button" variant="default" className="relative w-full sm:w-auto" disabled={!casket} onClick={() => setOpenUpdateLink(true)}><Link2 className="mr-2 h-4 w-4" /> Update Linked Item</Button>
            ) : (
              <Button type="button" variant="default" className="relative w-full sm:w-auto" disabled={!casket} onClick={() => setOpenLink(true)}><Link2 className="mr-2 h-4 w-4" /> Link to Item</Button>
            )}
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border">
          <Stat label="Current Stock" value={String(casket?.stock ?? 0)} icon={Boxes} valueClassName="text-lg sm:text-xl text-primary" />
          <Stat label="Price" value={formatCurrency(casket?.price ?? 0)} icon={Hash} valueClassName="text-lg sm:text-xl" />
        </div>

        <div className="relative mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border">
          <Stat label="Adjustments" value={`${totalAdjustments >= 0 ? "+" : ""}${totalAdjustments}`} icon={RefreshCw} valueClassName="text-blue-600" />
          <Stat label="Deliveries" value={`${totalDeliveries >= 0 ? "+" : ""}${totalDeliveries}`} icon={Truck} valueClassName="text-primary" />
          <Stat label="Returns" value={`${totalReturns >= 0 ? "+" : ""}${totalReturns}`} icon={RotateCcw} valueClassName="text-amber-600" />
        </div>
      </div>

      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight"><History className="h-4 w-4 text-muted-foreground" /> Transaction History</h2>
        <span className="text-xs text-muted-foreground">{sortedLogs.length} record{sortedLogs.length === 1 ? "" : "s"}</span>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          {sortedLogs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground"><History className="h-12 w-12 opacity-30" /><p className="text-lg font-medium">No transactions found</p></div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="w-[180px]">Date</TableHead>
                    <TableHead className="w-[200px]">Type</TableHead>
                    <TableHead className="w-[140px] text-right">Change</TableHead>
                    <TableHead className="w-[180px]">Reference</TableHead>
                    <TableHead>Note</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedLogs.map((log) => {
                    const change = Number(log.quantity_change)
                    const type = log.type?.toLowerCase() || ""
                    return (
                      <TableRow key={log.id} className="hover:bg-muted/30">
                        <TableCell className="text-sm whitespace-nowrap">{formatDate(log.created_at)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getTypeIcon(log.type)}
                            <Badge variant={getTypeBadgeVariant(log.type)} className="capitalize">{getTypeLabel(log.type)}</Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className={cn("inline-flex items-center gap-1 font-mono font-medium tabular-nums", getChangeColor(change))}>{getChangeIcon(change)}{change > 0 ? "+" : ""}{change}</span>
                        </TableCell>
                        <TableCell>
                          {type === "delivery" && log.delivery_id && (
                            <Link to={`/${rolePath}/deliveries/${log.delivery_id}`} className="cursor-pointer hover:underline"><div className="flex items-center gap-1 text-sm"><Link2 className="h-3.5 w-3.5 text-muted-foreground" /><span className="font-mono text-xs">{log.delivery?.delivery_number ?? log.delivery_id}</span></div></Link>
                          )}
                          {type === "return" && log.return_slip_id && (
                            <Link to={`/${rolePath}/returns/${log.return_slip_id}`} className="cursor-pointer hover:underline"><div className="flex items-center gap-1 text-sm"><Link2 className="h-3.5 w-3.5 text-muted-foreground" /><span className="font-mono text-xs">{log.return_slip?.return_number ?? log.return_slip_id}</span></div></Link>
                          )}
                          {type !== "delivery" && type !== "return" && <span className="text-sm text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell>{log.note ? <span className="text-sm break-words whitespace-pre-wrap text-muted-foreground">{log.note}</span> : <span className="text-sm text-muted-foreground/50">No note</span>}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ✅ EDIT DIALOG */}
      {casket && (
        <EditCasketDialog
          open={openEdit}
          setOpen={setOpenEdit}
          casket={casket}
          onSuccess={() => window.location.reload()} 
        />
      )}

      {casket && <AdjustCasketInventoryDialog open={openAdjust} setOpen={setOpenAdjust} currentCasket={casket} />}
      <LinkCasketToItemDialog open={openLink} setOpen={setOpenLink} casket={casket} />
      {casket?.item_detail?.id && <UpdateItemInventory open={openUpdateLink} setOpen={setOpenUpdateLink} item_detail_id={casket?.item_detail.id} />}

      {/* ✅ FULL-SCREEN IMAGE VIEWER */}
      {lightboxOpen && imageUrls.length > 0 && (
        <ImageLightbox
          images={imageUrls}
          index={Math.min(activeImage, imageUrls.length - 1)}
          alt={`${displayName} casket image`}
          onIndexChange={setActiveImage}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  )
}

function Stat({ label, value, icon: Icon, valueClassName }: { label: string; value: string; icon: React.ComponentType<{ className?: string }>; valueClassName?: string }) {
  return (
    <div className="bg-background p-4">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase"><Icon className="h-3 w-3" />{label}</div>
      <p className={cn("truncate font-mono text-sm font-semibold tabular-nums", valueClassName)}>{value}</p>
    </div>
  )
}