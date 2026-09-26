import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Package } from "lucide-react"
import AddPackageForm from "./AddPackageForm"

interface AddPackageModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    clientId: string
    clientName: string
    onSuccess?: () => void
}

const AddPackageModal = ({
    open,
    onOpenChange,
    clientId,
    clientName,
    onSuccess,
}: AddPackageModalProps) => {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl! max-h-[90vh] flex flex-col overflow-hidden p-0 sm:p-0">
                <div className="shrink-0 border-b px-4 pb-4 pt-6 sm:px-6">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-3 text-xl font-semibold tracking-tight sm:text-2xl">
                            <Package className="h-5 w-5 text-blue-600" />
                            Add New Package
                        </DialogTitle>
                        <DialogDescription className="mt-1 sm:mt-1.5">
                            Enroll a new package for{" "}
                            <span className="font-medium text-foreground">{clientName}</span>
                        </DialogDescription>
                    </DialogHeader>
                </div>
                <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
                    <AddPackageForm
                        clientId={clientId}
                        onSuccess={() => {
                            onSuccess?.()
                            onOpenChange(false)
                        }}
                        onCancel={() => onOpenChange(false)}
                    />
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default AddPackageModal