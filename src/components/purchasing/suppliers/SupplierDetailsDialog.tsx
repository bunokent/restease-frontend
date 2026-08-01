import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import {
  Mail,
  User,
  Phone,
  MapPin,
  Calendar,
  Package,
  Clock,
  ChevronRight,
} from "lucide-react"
import type { Supplier } from "@/types/purchasing.type.ts"
import * as React from "react"
import { Link } from "react-router-dom"

interface SupplierDetailsDialogProps {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  supplier: Supplier | null
}

const SupplierDetailsDialog = ({
  open,
  setOpen,
  supplier,
}: SupplierDetailsDialogProps) => {
  if (!supplier) return null

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0 sm:max-w-lg">
        {/* Header */}
        <div className="relative border-b px-5 pt-5 pb-4 sm:px-6 sm:pt-6 sm:pb-5">
          <DialogHeader className="relative">
            <div className="flex items-start gap-4">
              <Avatar className="h-14 w-14 shadow-sm ring-2 ring-primary/20 ring-offset-2 ring-offset-background sm:h-16 sm:w-16">
                <AvatarFallback className="bg-primary/10 text-base font-semibold text-primary sm:text-lg">
                  {getInitials(supplier.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 space-y-1.5">
                <DialogTitle className="truncate text-xl font-bold tracking-tight sm:text-2xl">
                  {supplier.name}
                </DialogTitle>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant={
                      supplier.status === "active" ? "default" : "destructive"
                    }
                    className="px-2.5 py-0 text-[10px] capitalize sm:px-3 sm:text-xs"
                  >
                    <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-current" />
                    {supplier.status}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="gap-1 px-2.5 py-0 text-[10px] font-normal sm:px-3 sm:text-xs"
                  >
                    <Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Since {supplier.since}
                  </Badge>
                </div>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* Content - Single column */}
        <div className="px-5 py-4 sm:px-6 sm:py-5">
          {/* Info Items - Single column */}
          <div className="space-y-2.5">
            {/* Contact Person */}
            <div className="group flex items-center gap-3 rounded-lg border bg-card px-3.5 py-3 transition-all hover:border-primary/20 hover:bg-muted/30 sm:px-4 sm:py-3.5">
              <div className="rounded-md bg-primary/10 p-1.5 text-primary transition-colors group-hover:bg-primary/20 sm:p-2">
                <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
              <div className="flex min-w-0 flex-1 items-baseline gap-1.5 sm:gap-2">
                <span className="text-[10px] font-semibold tracking-widest whitespace-nowrap text-muted-foreground uppercase sm:text-xs">
                  Contact
                </span>
                <span className="h-3 w-px bg-border" />
                <span className="truncate text-sm font-medium sm:text-base">
                  {supplier.contact_person}
                </span>
              </div>
            </div>

            {/* Email */}
            <div className="group flex items-center gap-3 rounded-lg border bg-card px-3.5 py-3 transition-all hover:border-primary/20 hover:bg-muted/30 sm:px-4 sm:py-3.5">
              <div className="rounded-md bg-primary/10 p-1.5 text-primary transition-colors group-hover:bg-primary/20 sm:p-2">
                <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
              <div className="flex min-w-0 flex-1 items-baseline gap-1.5 sm:gap-2">
                <span className="text-[10px] font-semibold tracking-widest whitespace-nowrap text-muted-foreground uppercase sm:text-xs">
                  Email
                </span>
                <span className="h-3 w-px bg-border" />
                <a
                  href={`mailto:${supplier.email}`}
                  className="truncate text-sm font-medium text-primary transition-colors hover:underline sm:text-base"
                >
                  {supplier.email}
                </a>
              </div>
            </div>

            {/* Phone */}
            <div className="group flex items-center gap-3 rounded-lg border bg-card px-3.5 py-3 transition-all hover:border-primary/20 hover:bg-muted/30 sm:px-4 sm:py-3.5">
              <div className="rounded-md bg-primary/10 p-1.5 text-primary transition-colors group-hover:bg-primary/20 sm:p-2">
                <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
              <div className="flex min-w-0 flex-1 items-baseline gap-1.5 sm:gap-2">
                <span className="text-[10px] font-semibold tracking-widest whitespace-nowrap text-muted-foreground uppercase sm:text-xs">
                  Phone
                </span>
                <span className="h-3 w-px bg-border" />
                <a
                  href={`tel:${supplier.contact_number}`}
                  className="truncate text-sm font-medium transition-colors hover:text-primary sm:text-base"
                >
                  {supplier.contact_number}
                </a>
              </div>
            </div>

            {/* Since */}
            <div className="group flex items-center gap-3 rounded-lg border bg-card px-3.5 py-3 transition-all hover:border-primary/20 hover:bg-muted/30 sm:px-4 sm:py-3.5">
              <div className="rounded-md bg-primary/10 p-1.5 text-primary transition-colors group-hover:bg-primary/20 sm:p-2">
                <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
              <div className="flex min-w-0 flex-1 items-baseline gap-1.5 sm:gap-2">
                <span className="text-[10px] font-semibold tracking-widest whitespace-nowrap text-muted-foreground uppercase sm:text-xs">
                  Since
                </span>
                <span className="h-3 w-px bg-border" />
                <span className="truncate text-sm font-medium sm:text-base">
                  {supplier.since}
                </span>
              </div>
            </div>
          </div>

          {/* Address Section */}
          <div className="mt-3 rounded-lg border p-3.5 transition-all hover:border-primary/20 sm:mt-4 sm:p-4">
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-primary/10 p-1.5 text-primary sm:p-2">
                <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-semibold tracking-widest text-muted-foreground uppercase sm:text-xs">
                  Address
                </span>
                <p className="mt-0.5 text-sm leading-relaxed font-medium sm:text-base">
                  {supplier.address}
                </p>
              </div>
            </div>
          </div>

          {/* Footer with stats */}
          <Separator className="my-4 sm:my-5" />
          <div className="flex items-center justify-between rounded-lg px-4 py-3 transition-colors hover:bg-muted/30 sm:px-5 sm:py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="rounded-md bg-primary/10 p-1.5 text-primary">
                <Package className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
              <span className="text-sm font-medium text-muted-foreground">
                Total Items
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link to={supplier.id + "/items"}>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold tabular-nums sm:text-2xl">
                    {supplier?.total_items || 0}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 sm:h-4 sm:w-4" />
                </div>
              </Link>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default SupplierDetailsDialog
