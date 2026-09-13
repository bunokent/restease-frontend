import { Button } from "@/components/ui/button"
import { X, Pencil, Trash2 } from "lucide-react"

interface BulkActionsBarProps {
  selectedCount: number
  onClear: () => void
  onBulkEdit: () => void
  onBulkDelete: () => void
}

const BulkActionsBar = ({
  selectedCount,
  onClear,
  onBulkEdit,
  onBulkDelete,
}: BulkActionsBarProps) => {
  if (selectedCount === 0) return null

  return (
    <div className="flex items-center justify-between rounded-md border bg-muted/50 px-4 py-3">
      <div className="flex items-center gap-3">
        <Button
          size="icon"
          variant="ghost"
          onClick={onClear}
          className="cursor-pointer"
        >
          <X className="h-4 w-4" />
        </Button>
        <span className="text-sm font-medium">{selectedCount} selected</span>
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          className="cursor-pointer"
          onClick={onBulkEdit}
        >
          <Pencil className="mr-2 h-4 w-4" />
          Bulk Edit
        </Button>
        <Button
          variant="destructive"
          className="cursor-pointer"
          onClick={onBulkDelete}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </Button>
      </div>
    </div>
  )
}

export default BulkActionsBar