import { useEffect, useMemo, useRef } from "react"
import { Camera, Folder, ImagePlus, X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface MultiImagePickerProps {
    value: File[]
    onChange: (files: File[]) => void
    /** Maximum number of images that can be selected. Defaults to 5. */
    max?: number
}

export function MultiImagePicker({ value, onChange, max = 5 }: MultiImagePickerProps) {
    const cameraInputRef = useRef<HTMLInputElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const previews = useMemo(
        () => value.map((file) => ({ url: URL.createObjectURL(file) })),
        [value]
    )

    useEffect(() => {
        return () => previews.forEach((preview) => URL.revokeObjectURL(preview.url))
    }, [previews])

    const remaining = Math.max(0, max - value.length)
    const atLimit = remaining === 0

    function addFiles(files: FileList | null) {
        if (!files?.length) return

        const next = [...value]
        for (const file of Array.from(files)) {
            if (next.length >= max) break
            if (!file.type.startsWith("image/")) continue
            next.push(file)
        }
        onChange(next)
    }

    function removeAt(index: number) {
        onChange(value.filter((_, i) => i !== index))
    }

    function resetInput(input: HTMLInputElement) {
        input.value = ""
    }

    return (
        <div className="space-y-3">
            <input
                ref={cameraInputRef}
                type="file"
                accept="image/*,dummy/allowAndroidCamera"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                    addFiles(e.target.files)
                    resetInput(e.target)
                }}
            />
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                    addFiles(e.target.files)
                    resetInput(e.target)
                }}
            />

            <div className="flex gap-2">
                <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    disabled={atLimit}
                    onClick={() => cameraInputRef.current?.click()}
                >
                    <Camera className="mr-1.5 h-4 w-4" /> Camera
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    disabled={atLimit}
                    onClick={() => fileInputRef.current?.click()}
                >
                    <Folder className="mr-1.5 h-4 w-4" /> File
                </Button>
            </div>

            <p className="text-xs text-muted-foreground">
                {value.length} of {max} images selected
                {atLimit ? " — maximum reached" : ` (${remaining} remaining)`}
            </p>

            {previews.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                    {previews.map((preview, index) => (
                        <div key={`${preview.url}-${index}`} className="relative aspect-square overflow-hidden rounded-md border">
                            <img
                                src={preview.url}
                                alt={`Selected image ${index + 1}`}
                                className="h-full w-full object-cover"
                            />
                            <button
                                type="button"
                                onClick={() => removeAt(index)}
                                className="absolute right-1 top-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow"
                                aria-label={`Remove image ${index + 1}`}
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    ))}

                    {!atLimit && (
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed text-muted-foreground hover:bg-muted/50"
                        >
                            <ImagePlus className="h-5 w-5" />
                            <span className="text-[10px] font-medium">Add</span>
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}
