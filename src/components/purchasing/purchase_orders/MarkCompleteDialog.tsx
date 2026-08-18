import {
  useState,
  useRef,
  type DragEvent,
  type ChangeEvent,
  type SetStateAction,
} from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Upload,
  X,
  FileImage,
  File,
  Calendar,
  Building2,
  FileText,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import {
  Attachment,
  AttachmentActions,
  AttachmentAction,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment"
import { Badge } from "@/components/ui/badge"
import type { PurchaseOrder } from "@/types/purchasing.type.ts"
import { markAsCompleted } from "@/services/purchasing.service.ts"
import * as React from "react"
import type { AxiosError } from "axios"

interface MarkCompleteDialogProps {
  open: boolean
  setOpen: (open: boolean) => void
  purchaseOrder: PurchaseOrder
  setPurchaseOrder: React.Dispatch<SetStateAction<PurchaseOrder>>
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"]
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".pdf"]
const maxSizeMB = 10

export function MarkCompleteDialog({
  open,
  setOpen,
  purchaseOrder,
  setPurchaseOrder,
}: MarkCompleteDialogProps) {
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const getFileExtension = (filename: string) => {
    return `.${filename.split(".").pop()?.toLowerCase() || ""}`
  }

  const isFileAllowed = (file: File) => {
    if (ALLOWED_TYPES.includes(file.type)) {
      return true
    }
    const ext = getFileExtension(file.name)
    return ALLOWED_EXTENSIONS.includes(ext)
  }

  const handleFileSelect = (selectedFile: File) => {
    if (!isFileAllowed(selectedFile)) {
      toast.error("Please select a valid file (JPG, PNG, or PDF).")
      return
    }
    if (selectedFile.size > maxSizeMB * 1024 * 1024) {
      toast.error(`File size exceeds ${maxSizeMB}MB limit.`)
      return
    }
    setFile(selectedFile)
  }

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      handleFileSelect(selectedFile)
    }
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const droppedFile = e.dataTransfer.files?.[0]
    if (droppedFile) {
      handleFileSelect(droppedFile)
    }
  }

  const handleRemoveFile = () => {
    setFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  async function handleSubmit() {
    if (!file) {
      toast.error("Please select a receipt file.")
      return
    }

    try {
      setIsUploading(true)

      const response = await markAsCompleted(purchaseOrder.id, {
        receipt: file,
      })

      toast.success(response.message)
      setPurchaseOrder(response.data)
      setOpen(false)
      setFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response) {
        if (axiosError.response.status >= 400) {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error
          toast.error(axiosError.response.data.message)
        }
      }
    } finally {
      setIsUploading(false)
    }
  }

  const getFileIcon = (file: File) => {
    if (file.type === "application/pdf") {
      return <File className="h-5 w-5 text-red-500" />
    }
    return <FileImage className="h-5 w-5 text-blue-500" />
  }

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "N/A"
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    } catch {
      return dateString
    }
  }

  const supplierName =
    purchaseOrder.supplier?.name ??
    `Supplier #${purchaseOrder.supplier_id?.slice(0, 8) ?? "N/A"}`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Mark as Complete</DialogTitle>
          <DialogDescription>
            Upload a receipt image (JPG, PNG, or PDF) to mark this purchase
            order as completed.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5 rounded-md border bg-muted/30 p-3">
          <div className="flex items-center gap-2 text-sm">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{purchaseOrder.po_number}</span>
            <Badge variant="outline" className="ml-auto text-xs">
              {purchaseOrder.status}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Building2 className="h-4 w-4" />
            <span>{supplierName}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>Due: {formatDate(purchaseOrder.due_date)}</span>
          </div>
        </div>

        <div className="space-y-4 py-2">
          {!file ? (
            <div
              className={cn(
                "relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 transition-colors",
                isDragging
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:bg-muted/50"
              )}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <Upload className="mb-2 h-10 w-10 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">
                Drag & drop your receipt here
              </p>
              <p className="text-xs text-muted-foreground">
                or click to browse (JPG, PNG, PDF • max {maxSizeMB}MB)
              </p>
              <Input
                ref={fileInputRef}
                type="file"
                accept={".jpg,.jpeg,.png,.pdf"}
                className="absolute inset-0 cursor-pointer opacity-0"
                onChange={handleInputChange}
              />
            </div>
          ) : (
            <Attachment>
              <AttachmentMedia>{getFileIcon(file)}</AttachmentMedia>
              <AttachmentContent className="w-100">
                <AttachmentTitle>{file.name}</AttachmentTitle>
                <AttachmentDescription>
                  {(file.size / 1024).toFixed(1)} KB •{" "}
                  {file.type === "application/pdf" ? "PDF" : "Image"}
                </AttachmentDescription>
              </AttachmentContent>
              <AttachmentActions>
                <AttachmentAction
                  aria-label="Remove receipt"
                  onClick={handleRemoveFile}
                >
                  <X className="h-4 w-4" />
                </AttachmentAction>
              </AttachmentActions>
            </Attachment>
          )}
        </div>

        <DialogFooter>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!file || isUploading}
              className="cursor-pointer"
            >
              {isUploading ? "Uploading..." : "Upload Receipt"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
