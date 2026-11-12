/**
 * Supported image formats for uploads. Mirrors the backend rule
 * (`mimes:jpeg,png,jpg,gif,webp`) — SVG and everything else is rejected.
 */
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
] as const

export const ALLOWED_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp"]

/** `accept` value for file inputs so the picker favours supported formats. */
export const ALLOWED_IMAGE_ACCEPT = ALLOWED_IMAGE_MIME_TYPES.join(",")

/** Human-readable list of supported formats, used in validation messages. */
export const SUPPORTED_IMAGE_FORMATS_LABEL = "JPG, PNG, GIF or WebP"

/**
 * Whether a picked file is an allowed image format. SVG is always rejected
 * (even though browsers report it as `image/*`), and files with an empty MIME
 * type fall back to the extension check.
 */
export function isSupportedImage(file: File): boolean {
  const type = (file.type || "").toLowerCase()

  if (type === "image/svg+xml") return false
  if ((ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(type)) return true

  if (!type) {
    const extension = file.name.split(".").pop()?.toLowerCase() ?? ""
    return ALLOWED_IMAGE_EXTENSIONS.includes(extension)
  }

  return false
}
