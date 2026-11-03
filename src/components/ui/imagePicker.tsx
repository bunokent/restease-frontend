
import { useEffect, useRef, useState } from "react";
import { Camera, Folder } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ImagePicker({
    value,
    onChange,
}: {
    value: File | null;
    onChange: (file: File | null) => void;
}) {
    const [preview, setPreview] = useState<string | null>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!value) return setPreview(null);
        const url = URL.createObjectURL(value);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [value]);

    return (
        <div className="space-y-2">
            <input
                ref={cameraInputRef}
                type="file"
                accept="image/*,dummy/allowAndroidCamera"
                capture="environment"
                className="hidden"
                onChange={(e) => onChange(e.target.files?.[0] ?? null)}
            />
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onChange(e.target.files?.[0] ?? null)}
            />

            <div className="flex gap-2">
                <Button type="button" variant="outline" className="flex-1" onClick={() => cameraInputRef.current?.click()}>
                    <Camera className="mr-1.5 h-4 w-4" /> Camera
                </Button>
                <Button type="button" variant="outline" className="flex-1" onClick={() => fileInputRef.current?.click()}>
                    <Folder className="mr-1.5 h-4 w-4" /> File
                </Button>
            </div>

            {preview && (
                <div className="relative mt-2 overflow-hidden rounded-md border">
                    <img src={preview} alt="preview" className="max-h-40 w-full object-contain" />
                    <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute right-2 top-2 h-7 px-2"
                        onClick={() => onChange(null)}
                    >
                        Remove
                    </Button>
                </div>
            )}
        </div>
    );
}