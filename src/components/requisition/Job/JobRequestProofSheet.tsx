import { useEffect, useState } from "react";
import { Camera, FileText, Loader2, Upload, X, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";

import { submitJobProof } from "@/services/requisition.service";
import type { JobFulfillment, JobRequest } from "@/types/requisition.type";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Props {
    request: JobRequest;
    fulfillment: JobFulfillment;
    onSuccess: () => void;
    onOpenChange: (open: boolean) => void;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB, matches the backend rule
const ACCEPTED = "image/jpeg,image/png,image/webp,application/pdf";

function extractErrorMessage(error: unknown): string {
    const axiosError = error as AxiosError;
    const data = axiosError.response?.data as
        | { message?: string; errors?: Record<string, string[]> }
        | undefined;

    if (data?.errors) {
        const first = Object.values(data.errors)[0]?.[0];
        if (first) return first;
    }

    return data?.message || "Failed to submit the completion proof.";
}

/**
 * Mobile-first bottom sheet used by the responsible employee to submit
 * completion proof. The employee can take a photo with the camera or upload
 * files, previews every attachment, and submits — which moves the request to
 * pending_verification rather than straight to completed.
 */
export default function JobRequestProofSheet({
    request,
    fulfillment,
    onSuccess,
    onOpenChange,
}: Props) {
    const [files, setFiles] = useState<File[]>([]);
    const [previews, setPreviews] = useState<string[]>([]);
    const [remarks, setRemarks] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isResubmission = request.status === "pending_verification";
    const existingProofCount = fulfillment.proofs?.length ?? 0;

    // Revoke object URLs whenever the preview list changes or the sheet closes.
    useEffect(() => {
        return () => {
            setPreviews((current) => {
                current.forEach((url) => URL.revokeObjectURL(url));
                return [];
            });
        };
    }, []);

    function addFiles(list: FileList | null) {
        if (!list) return;

        const accepted: File[] = [];
        const rejected: string[] = [];

        Array.from(list).forEach((file) => {
            if (file.size > MAX_FILE_BYTES) {
                rejected.push(`${file.name} is over 10MB.`);
                return;
            }
            accepted.push(file);
        });

        if (rejected.length) {
            toast.error(rejected[0]);
        }

        if (!accepted.length) return;

        setFiles((current) => [...current, ...accepted]);
        setPreviews((current) => [
            ...current,
            ...accepted.map((file) =>
                file.type.startsWith("image/")
                    ? URL.createObjectURL(file)
                    : ""
            ),
        ]);
    }

    function removeFile(index: number) {
        setFiles((current) => current.filter((_, i) => i !== index));
        setPreviews((current) => {
            const url = current[index];
            if (url) URL.revokeObjectURL(url);
            return current.filter((_, i) => i !== index);
        });
    }

    async function handleSubmit() {
        if (!files.length) {
            setError("Add at least one completion proof.");
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            await submitJobProof(fulfillment.id, {
                submission_remarks: remarks.trim() || null,
                proofs: files,
            });

            toast.success(
                "Completion proof submitted for admin verification."
            );
            onSuccess();
            onOpenChange(false);
        } catch (err) {
            const message = extractErrorMessage(err);
            setError(message);
            toast.error(message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <Sheet open onOpenChange={onOpenChange}>
            <SheetContent
                side="bottom"
                className="mx-4 mb-4 flex max-h-[92vh] flex-col gap-4 rounded-3xl px-5 py-4"
            >
                <SheetHeader className="shrink-0">
                    <SheetTitle className="text-lg">
                        {isResubmission
                            ? "Update submission"
                            : "Submit completion proof"}
                    </SheetTitle>
                    <SheetDescription>
                        Upload a photo or file showing the completed job. The
                        admin will verify it before the request is completed.
                    </SheetDescription>
                </SheetHeader>

                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto">
                    {request.correction_reason && (
                        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-3">
                            <p className="text-xs font-semibold text-amber-700 dark:text-amber-500">
                                Returned for correction
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {request.correction_reason}
                            </p>
                        </div>
                    )}

                    {existingProofCount > 0 && (
                        <div className="rounded-2xl border bg-muted/30 p-3">
                            <p className="text-xs font-semibold text-muted-foreground">
                                Previously submitted proof (
                                {existingProofCount})
                            </p>
                            <div className="mt-2 grid grid-cols-3 gap-2">
                                {fulfillment.proofs?.map((proof) => (
                                    <a
                                        key={proof.id}
                                        href={proof.file_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="block aspect-square overflow-hidden rounded-xl border"
                                    >
                                        <img
                                            src={proof.file_url}
                                            alt={proof.original_name || "Proof"}
                                            className="h-full w-full object-cover"
                                        />
                                    </a>
                                ))}
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground">
                                New files below will be added to your
                                submission.
                            </p>
                        </div>
                    )}

                    {/* Camera / upload choices */}
                    <div className="grid grid-cols-2 gap-3">
                        <label
                            className={cn(
                                "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-5 text-center",
                                "transition-colors hover:border-primary/50 hover:bg-muted/30"
                            )}
                        >
                            <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                className="sr-only"
                                onChange={(e) => {
                                    addFiles(e.target.files);
                                    e.target.value = "";
                                }}
                            />
                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <Camera className="h-5 w-5" />
                            </span>
                            <span className="text-sm font-medium">
                                Take Photo
                            </span>
                        </label>

                        <label
                            className={cn(
                                "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-5 text-center",
                                "transition-colors hover:border-primary/50 hover:bg-muted/30"
                            )}
                        >
                            <input
                                type="file"
                                accept={ACCEPTED}
                                multiple
                                className="sr-only"
                                onChange={(e) => {
                                    addFiles(e.target.files);
                                    e.target.value = "";
                                }}
                            />
                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <Upload className="h-5 w-5" />
                            </span>
                            <span className="text-sm font-medium">
                                Upload File
                            </span>
                        </label>
                    </div>

                    {/* Previews */}
                    {files.length > 0 && (
                        <div className="space-y-2">
                            <Label>
                                Attached proof ({files.length})
                            </Label>
                            <ul className="space-y-2">
                                {files.map((file, index) => {
                                    const preview = previews[index];
                                    const isImage = file.type.startsWith(
                                        "image/"
                                    );

                                    return (
                                        <li
                                            key={`${file.name}-${index}`}
                                            className="flex items-center gap-3 rounded-2xl border p-2"
                                        >
                                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                                                {isImage && preview ? (
                                                    <img
                                                        src={preview}
                                                        alt={file.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center">
                                                        <FileText className="h-6 w-6 text-muted-foreground" />
                                                    </div>
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium">
                                                    {file.name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {(file.size / 1024).toFixed(0)}{" "}
                                                    KB
                                                </p>
                                            </div>

                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="shrink-0 text-muted-foreground"
                                                onClick={() =>
                                                    removeFile(index)
                                                }
                                                disabled={submitting}
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </li>
                                    );
                                })}
                            </ul>

                            <label
                                className={cn(
                                    "flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed p-3 text-sm font-medium",
                                    "text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                                )}
                            >
                                <input
                                    type="file"
                                    accept={ACCEPTED}
                                    multiple
                                    className="sr-only"
                                    onChange={(e) => {
                                        addFiles(e.target.files);
                                        e.target.value = "";
                                    }}
                                />
                                <Plus className="h-4 w-4" />
                                Add more proof
                            </label>
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label>Remarks (optional)</Label>
                        <Textarea
                            rows={3}
                            placeholder="Add a note about the work done..."
                            value={remarks}
                            onChange={(e) => setRemarks(e.target.value)}
                            disabled={submitting}
                        />
                    </div>

                    {error && (
                        <p className="text-sm text-destructive">{error}</p>
                    )}
                </div>

                <div className="shrink-0 space-y-2 pt-2">
                    <Button
                        className="w-full"
                        size="lg"
                        onClick={handleSubmit}
                        disabled={submitting || !files.length}
                    >
                        {submitting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Submitting...
                            </>
                        ) : (
                            "Submit for Verification"
                        )}
                    </Button>

                    {!files.length && (
                        <p className="text-center text-xs text-muted-foreground">
                            Add at least one photo or file to continue.
                        </p>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    );
}
