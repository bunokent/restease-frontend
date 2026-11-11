import { useState } from "react"
import { Image as ImageIcon, Maximize2, Palette, Ruler } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { formatPeso } from "@/lib/money"
import type { Casket } from "@/types/plan.type"
import { ImageLightbox } from "@/components/ui/imageLightbox"

/** Resolves a casket image storage path to a full backend URL. */
const getImageUrl = (path: string | null | undefined) => {
  if (!path) return null
  const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:8000"
  return `${backendUrl}/storage/${path}`
}

interface CasketPreviewProps {
  /** The casket included in the (selected) service package. */
  casket: Casket | null
  className?: string
}

/**
 * Displays the casket image (primary + thumbnails) bundled with a service
 * package, plus its type/color/size/price. Clicking the main image opens a
 * full-screen lightbox. Used when enrolling a client or adding a package so
 * the buyer can see exactly which casket the package includes.
 */
export function CasketPreview({ casket, className }: CasketPreviewProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [activeImage, setActiveImage] = useState(0)
  // Track image URLs that failed to load (e.g. missing storage symlink / 404)
  const [failedImageUrls, setFailedImageUrls] = useState<Set<string>>(new Set())

  if (!casket) return null

  const imagePaths = casket.image_paths?.length
    ? casket.image_paths
    : casket.image_path
      ? [casket.image_path]
      : []

  const imageUrls = imagePaths
    .map((path) => getImageUrl(path))
    .filter((url): url is string => Boolean(url))

  const imageUrl = imageUrls[activeImage] ?? imageUrls[0]
  const displayName = casket.type
    ? `${casket.type.charAt(0).toUpperCase()}${casket.type.slice(1)} Casket`
    : "Casket"

  return (
    <div className={cn("rounded-lg border bg-card p-4", className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* Image + thumbnails */}
        <div className="flex shrink-0 flex-col gap-2">
          <button
            type="button"
            onClick={() => imageUrl && setLightboxOpen(true)}
            disabled={!imageUrl}
            aria-label={imageUrl ? "View full image" : "No image available"}
            className={cn(
              "group relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-xl border bg-muted shadow-sm sm:h-48 sm:w-48",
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
                      e.currentTarget.style.display = "none"
                    }}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-muted-foreground/50 h-full w-full">
                    <ImageIcon className="h-8 w-8 mb-1 opacity-50" />
                    <span className="text-[10px] uppercase font-medium opacity-50">
                      Image failed to load
                    </span>
                  </div>
                )}
                <span
                  className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-opacity group-hover:bg-black/30 group-hover:opacity-100"
                >
                  <Maximize2 className="h-6 w-6 text-white" />
                </span>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center text-muted-foreground/50 h-full w-full">
                <ImageIcon className="h-8 w-8 mb-1" />
                <span className="text-[10px] uppercase font-medium">No Image</span>
              </div>
            )}
          </button>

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
                      e.currentTarget.style.display = "none"
                    }}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-3">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
              Included Casket
            </p>
            <h2 className="mt-1 font-semibold text-lg">{displayName}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {casket.color && (
              <Badge variant="outline" className="gap-1.5 rounded-full capitalize">
                <Palette className="h-3 w-3" /> {casket.color}
              </Badge>
            )}
            {casket.size && (
              <Badge variant="secondary" className="gap-1.5 rounded-full capitalize">
                <Ruler className="h-3 w-3" /> {casket.size}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <span className="text-muted-foreground text-xs">Price</span>
            <span>{formatPeso(casket.price)}</span>
          </div>
        </div>
      </div>

      {lightboxOpen && imageUrls.length > 0 && (
        <ImageLightbox
          images={imageUrls}
          index={activeImage}
          alt={displayName}
          onClose={() => setLightboxOpen(false)}
          onIndexChange={setActiveImage}
        />
      )}
    </div>
  )
}
