import { useEffect, useMemo } from "react"
import { cn } from "@/lib/utils"

/**
 * Fallback shown when an item detail has no uploaded image.
 * Lives in `public/` so it is served from the app root.
 */
const DEFAULT_ITEM_IMAGE = "/default-item-image.svg"

/**
 * Build the public URL for a stored item image path.
 *
 * The backend stores relative paths (e.g. `item_images/abc.jpg`) and serves
 * them through the `public/storage` symlink, so the frontend prefixes the
 * API origin — the same approach used by the casket inventory.
 */
function getStoredItemImageUrl(path: string | null | undefined): string | null {
  if (!path) return null

  const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:8000"
  return `${backendUrl}/storage/${path}`
}

interface ItemImageProps {
  /** Stored image path from the API (`item_detail.image`). */
  path?: string | null
  /** A not-yet-uploaded file, used for instant previews. */
  file?: File | null
  alt?: string
  className?: string
}

/**
 * Renders an item image, preferring a local file preview, then the stored
 * image, and finally the default placeholder.
 */
export function ItemImage({ path, file, alt, className }: ItemImageProps) {
  const fileUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file]
  )

  useEffect(() => {
    return () => {
      if (fileUrl) URL.revokeObjectURL(fileUrl)
    }
  }, [fileUrl])

  const src = fileUrl ?? getStoredItemImageUrl(path) ?? DEFAULT_ITEM_IMAGE

  return (
    <img
      src={src}
      alt={alt ?? "Item image"}
      loading="lazy"
      className={cn("h-full w-full object-cover", className)}
    />
  )
}

export default ItemImage
