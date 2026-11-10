import { useEffect } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface ImageLightboxProps {
    /** Full URLs of every image in the gallery. */
    images: string[]
    /** Index of the image currently being viewed. */
    index: number
    alt: string
    onClose: () => void
    /** Called when the user navigates with the arrow buttons or keyboard. */
    onIndexChange?: (index: number) => void
}

/**
 * Full-screen image viewer. Click the backdrop or press Escape to close.
 * Use the arrow buttons (or the left/right keys) to move between images.
 */
export function ImageLightbox({
    images,
    index,
    alt,
    onClose,
    onIndexChange,
}: ImageLightboxProps) {
    const total = images.length
    const src = images[index]
    const hasMultiple = total > 1

    useEffect(() => {
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = "hidden"

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onClose()
                return
            }
            if (!hasMultiple) return

            if (event.key === "ArrowLeft") {
                onIndexChange?.((index - 1 + total) % total)
            }
            if (event.key === "ArrowRight") {
                onIndexChange?.((index + 1) % total)
            }
        }

        window.addEventListener("keydown", handleKeyDown)

        return () => {
            window.removeEventListener("keydown", handleKeyDown)
            document.body.style.overflow = previousOverflow
        }
    }, [hasMultiple, index, onClose, onIndexChange, total])

    if (!src) return null

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            className="fixed inset-0 z-[100] flex flex-col bg-black/90 backdrop-blur-sm"
            onClick={onClose}
        >
            <button
                type="button"
                onClick={onClose}
                aria-label="Close image preview"
                className={cn(
                    "absolute right-4 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full",
                    "bg-white/10 text-white backdrop-blur transition-colors",
                    "hover:bg-white/20 active:bg-white/30",
                    "top-[max(1rem,env(safe-area-inset-top))]"
                )}
            >
                <X className="h-5 w-5" />
            </button>

            {hasMultiple && (
                <>
                    <button
                        type="button"
                        aria-label="Previous image"
                        onClick={(event) => {
                            event.stopPropagation()
                            onIndexChange?.((index - 1 + total) % total)
                        }}
                        className="absolute top-1/2 left-4 z-10 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20 active:bg-white/30"
                    >
                        <ChevronLeft className="h-6 w-6" />
                    </button>
                    <button
                        type="button"
                        aria-label="Next image"
                        onClick={(event) => {
                            event.stopPropagation()
                            onIndexChange?.((index + 1) % total)
                        }}
                        className="absolute top-1/2 right-4 z-10 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20 active:bg-white/30"
                    >
                        <ChevronRight className="h-6 w-6" />
                    </button>
                </>
            )}

            <div className="flex min-h-0 flex-1 items-center justify-center p-4">
                <img
                    src={src}
                    alt={alt}
                    onClick={(event) => event.stopPropagation()}
                    className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
                />
            </div>

            <div className="px-6 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
                <p className="text-sm font-medium text-white/90">{alt}</p>
                <p className="mt-0.5 text-xs text-white/50">
                    {hasMultiple ? `${index + 1} of ${total} • ` : ""}Tap outside to close
                </p>
            </div>
        </div>
    )
}
