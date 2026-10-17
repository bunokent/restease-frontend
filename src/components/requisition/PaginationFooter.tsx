import { Button } from "@/components/ui/button";

interface Props {
    currentPage: number;
    lastPage: number;
    from: number | null;
    to: number | null;
    total: number;
    onPageChange: (page: number) => void;
    disabled?: boolean;
    itemLabel?: string;
}

/**
 * Shared list footer with a "Showing X–Y of Z" summary and Previous/Next
 * controls. Mirrors the pagination row used across the admin tables.
 */
export default function PaginationFooter({
    currentPage,
    lastPage,
    from,
    to,
    total,
    onPageChange,
    disabled = false,
    itemLabel = "items",
}: Props) {
    const last = Math.max(lastPage, 1);

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-3 text-sm">
            <span className="text-muted-foreground">
                Showing {from ?? 0}–{to ?? 0} of {total} {itemLabel}
            </span>

            <div className="flex items-center gap-2">
                <Button
                    size="sm"
                    variant="outline"
                    className="cursor-pointer"
                    disabled={disabled || currentPage <= 1}
                    onClick={() => onPageChange(currentPage - 1)}
                >
                    Previous
                </Button>

                <span className="text-muted-foreground">
                    Page {currentPage} of {last}
                </span>

                <Button
                    size="sm"
                    variant="outline"
                    className="cursor-pointer"
                    disabled={disabled || currentPage >= last}
                    onClick={() => onPageChange(currentPage + 1)}
                >
                    Next
                </Button>
            </div>
        </div>
    );
}
