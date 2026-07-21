import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Building2, Mail, User, Phone, MapPin } from "lucide-react"
import type { Supplier } from "@/types/purchasing.type.ts"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import * as React from "react"

interface props {
  supplier: Supplier
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
}

const SupplierProfile = ({ supplier, open, setOpen }: props) => {
  // Get initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-fit max-w-[95vw] min-w-[90vw] p-0 sm:min-w-100 md:min-w-125 lg:min-w-150">
        <DialogHeader className="sr-only">
          <DialogTitle>Supplier Profile</DialogTitle>
        </DialogHeader>

        <Card className="w-full border-0 shadow-none">
          <CardHeader className="relative">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 border-2 border-background shadow-md">
                  <AvatarFallback className="bg-linear-to-br from-blue-500/10 to-purple-600/10 text-lg font-semibold text-blue-600">
                    {getInitials(supplier.name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-2xl font-semibold tracking-tight">
                    {supplier.name}
                  </CardTitle>
                  <CardDescription className="mt-1 flex items-center gap-2">
                    <Badge variant="secondary" className="font-normal">
                      Supplier
                    </Badge>
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Contact Person */}
              <div className="flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50">
                <User className="mt-0.5 h-5 w-5 text-muted-foreground" />
                <div className="space-y-1">
                  <p className="text-sm leading-none font-medium">
                    Contact Person
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {supplier.contact_person}
                  </p>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50">
                <Mail className="mt-0.5 h-5 w-5 text-muted-foreground" />
                <div className="space-y-1">
                  <p className="text-sm leading-none font-medium">Email</p>
                  <p className="text-sm break-all text-muted-foreground">
                    {supplier.email}
                  </p>
                </div>
              </div>

              {/* Contact Number */}
              <div className="flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50">
                <Phone className="mt-0.5 h-5 w-5 text-muted-foreground" />
                <div className="space-y-1">
                  <p className="text-sm leading-none font-medium">
                    Contact Number
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {supplier.contact_number}
                  </p>
                </div>
              </div>

              {/* Address */}
              <div className="flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50">
                <MapPin className="mt-0.5 h-5 w-5 text-muted-foreground" />
                <div className="space-y-1">
                  <p className="text-sm leading-none font-medium">Address</p>
                  <p className="text-sm text-muted-foreground">
                    {supplier.address}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>

          <CardFooter className="border-t bg-muted/20 px-6 py-4">
            <div className="flex w-full items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  Supplier since {supplier.since}
                </span>
              </div>
            </div>
          </CardFooter>
        </Card>
      </DialogContent>
    </Dialog>
  )
}

export default SupplierProfile
