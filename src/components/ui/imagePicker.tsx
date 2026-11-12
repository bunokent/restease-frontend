import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Camera, Folder } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    ALLOWED_IMAGE_ACCEPT,
    SUPPORTED_IMAGE_FORMATS_LABEL,
    isSupportedImage,
} from "@/lib/imageUpload";

export function ImagePicker({
    value,
    onChange,
    showCamera = true,
}: {
    value: File | null;
    onChange: (file: File | null) => void;
    /** Show the camera capture button. Set to false for file-upload only. */
    showCamera?: boolean;
}) {
    const cameraInputRef = useRef<HTMLInputElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [error, setError] = useState<string | null>(null);

    const preview = useMemo(
        () => (value ? URL.createObjectURL(value) : null),
        [value]
    );

    useEffect(() => {
        return () => {
            if (preview) URL.revokeObjectURL(preview);
        };
    }, [preview]);

    function handleSelect(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0] ?? null;

        // Reset the input so selecting the same file again still fires onChange.
        event.target.value = "";

        if (file && !isSupportedImage(file)) {
            setError(
                `"${file.name}" is not supported. Upload a ${SUPPORTED_IMAGE_FORMATS_LABEL} image.`
            );
            return;
        }

        setError(null);
        onChange(file);
    }

    function handleRemove() {
        setError(null);
        onChange(null);
    }

    return (
        <div className="space-y-2">
            {showCamera && (
                <input
                    ref={cameraInputRef}
                    type="file"
                    accept={`${ALLOWED_IMAGE_ACCEPT},dummy/allowAndroidCamera`}
                    capture="environment"
                    className="hidden"
                    onChange={handleSelect}
                />
            )}
            <input
                ref={fileInputRef}
                type="file"
                accept={ALLOWED_IMAGE_ACCEPT}
                className="hidden"
                onChange={handleSelect}
            />

            <div className="flex gap-2">
                {showCamera && (
                    <Button type="button" variant="outline" className="flex-1" onClick={() => cameraInputRef.current?.click()}>
                        <Camera className="mr-1.5 h-4 w-4" /> Camera
                    </Button>
                )}
                <Button type="button" variant="outline" className="flex-1" onClick={() => fileInputRef.current?.click()}>
                    <Folder className="mr-1.5 h-4 w-4" /> File
                </Button>
            </div>

            {error && (
                <p className="text-xs font-medium text-destructive">{error}</p>
            )}

            {preview && (
                <div className="relative mt-2 overflow-hidden rounded-md border">
                    <img src={preview} alt="preview" className="max-h-40 w-full object-contain" />
                    <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute right-2 top-2 h-7 px-2"
                        onClick={handleRemove}
                    >
                        Remove
                    </Button>
                </div>
            )}
        </div>
    );
}
