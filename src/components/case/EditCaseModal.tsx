import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import type { FuneralCase } from "@/types/case.type"

interface Props {
    open: boolean
    funeralCase: FuneralCase | null
    onClose: () => void
    onSuccess?: () => void
}

const EditFuneralCaseModal = ({ open, funeralCase, onClose }: Props) => {
    if (!funeralCase) return null

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Edit Funeral Case</DialogTitle>
                    <DialogDescription>
                        Editing for {funeralCase.case_number} — coming soon.
                    </DialogDescription>
                </DialogHeader>
            </DialogContent>
        </Dialog>
    )
}

export default EditFuneralCaseModal