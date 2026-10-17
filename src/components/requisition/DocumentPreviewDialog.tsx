import { Download, ExternalLink, FileText } from "lucide-react";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
    url: string | null | undefined;
    title?: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

function previewKind(url: string): "image" | "pdf" | "other" {
    const clean = url.split("?")[0].split("#")[0].toLowerCase();
    if (/\.(png|jpe?g|gif|webp|avif|bmp|svg)$/.test(clean)) return "image";
    if (/\.pdf$/.test(clean)) return "pdf";
    return "other";
}

/**
 * In-app preview for a uploaded supporting document. Images and PDFs render
 * inline; any other file type falls back to open/download actions.
 */
export default function DocumentPreviewDialog({
    url,
    title = "Attachment preview",
    open,
    onOpenChange,
}: Props) {
    if (!url) return null;

    const kind = previewKind(url);
    const buttonClass = buttonVariants({ variant: "outline", size: "sm" });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[92vh] flex-col gap-4 overflow-hidden sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription className="truncate">
                        {url}
                    </DialogDescription>
                </DialogHeader>

                <div className="min-h-0 flex-1 overflow-auto rounded-lg border bg-muted/30 p-2">
                    {kind === "image" ? (
                        <img
                            src={url}
                            alt={title}
                            className="mx-auto max-h-[70vh] w-auto rounded object-contain"
                        />
                    ) : kind === "pdf" ? (
                        <iframe
                            src={url}
                            title={title}
                            className="h-[70vh] w-full rounded border-0"
                        />
                    ) : (
                        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
                                <FileText className="h-5 w-5 text-muted-foreground" />
                            </span>
                            <p className="text-sm font-medium">
                                Preview not available
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Open or download the file to view it.
                            </p>
                        </div>
                    )}
                </div>

                <div className="flex justify-end gap-2">
                    <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className={cn(buttonClass)}
                    >
                        <ExternalLink className="h-4 w-4" />
                        Open in new tab
                    </a>
                    <a href={url} download className={cn(buttonClass)}>
                        <Download className="h-4 w-4" />
                        Download
                    </a>
                </div>
            </DialogContent>
        </Dialog>
    );
}
