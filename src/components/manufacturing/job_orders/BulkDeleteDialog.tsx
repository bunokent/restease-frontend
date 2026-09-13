import { useState } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { bulkDeleteJobOrders } from "@/services/manufacturing.service"

interface BulkDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedIds: number[]
  onSuccess?: () => void
}

const BulkDeleteDialog = ({
  open,
  onOpenChange,
  selectedIds,
  onSuccess,
}: BulkDeleteDialogProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleDelete() {
    try {
      setIsSubmitting(true)
      const result = await bulkDeleteJobOrders(selectedIds)

      if (result.blocked.length > 0) {
        toast.warning(
          `${result.deleted} deleted. ${result.blocked.length} skipped (already accepted).`
        )
      } else {
        toast.success(`${result.deleted} job order(s) deleted.`)
      }

      onOpenChange(false)
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(axiosError.response?.data?.message || "Failed to delete.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete {selectedIds.length} job order(s)?</DialogTitle>
        </DialogHeader>

        <p className="text-sm text-muted-foreground">
          This action cannot be undone. Only job orders not yet accepted by a
          carpenter will be deleted.
        </p>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isSubmitting}
            onClick={handleDelete}
            className="cursor-pointer"
          >
            {isSubmitting ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default BulkDeleteDialog