import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Mail,
  User,
  Phone,
  MapPin,
  Calendar,
  Pencil,
  Package,
} from "lucide-react"
import type { Supplier } from "@/types/purchasing.type.ts"
import * as React from "react"
import { Link } from "react-router-dom"

interface Props {
  suppliers: Supplier[]
  setOpenUpdate: React.Dispatch<React.SetStateAction<boolean>>
  setCurrentSupplier: React.Dispatch<React.SetStateAction<Supplier | null>>
}

const SuppliersCardList = ({
  suppliers,
  setOpenUpdate,
  setCurrentSupplier,
}: Props) => {
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }
  return (
    <>
      {suppliers?.length > 0 ? (
        suppliers.map((supplier) => (
          <Card
            key={supplier.id}
            className="flex flex-col overflow-hidden border bg-card text-card-foreground transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg"
          >
            <CardHeader className="pb-2">
              <div className="flex items-start gap-4">
                <Avatar className="h-14 w-14">
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {getInitials(supplier.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <CardTitle className="truncate text-lg font-semibold">
                    {supplier.name}
                  </CardTitle>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="text-xs">
                      Supplier
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      Since {supplier.since}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="flex flex-1 flex-col pt-2">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {/* Contact Person */}
                <div className="flex items-center gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                  <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                      Contact
                    </p>
                    <p className="truncate text-sm font-medium">
                      {supplier.contact_person}
                    </p>
                  </div>
                </div>

                {/* Email */}
                <div className="flex items-center gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                  <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                      Email
                    </p>
                    <a
                      href={`mailto:${supplier.email}`}
                      className="block truncate text-sm font-medium transition-colors hover:text-primary"
                    >
                      {supplier.email}
                    </a>
                  </div>
                </div>

                {/* Contact Number */}
                <div className="flex items-center gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                  <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                      Phone
                    </p>
                    <a
                      href={`tel:${supplier.contact_number}`}
                      className="block truncate text-sm font-medium transition-colors hover:text-primary"
                    >
                      {supplier.contact_number}
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                  <Calendar className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                      Since
                    </p>
                    <p className="text-sm font-medium">{supplier.since}</p>
                  </div>
                </div>
              </div>

              {/* Address */}
              <div className="mt-1 flex items-start gap-2 rounded-lg border-t p-2 pt-3 transition-colors hover:bg-muted/50">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                    Address
                  </p>
                  <p className="truncate text-sm font-medium">
                    {supplier.address}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 flex items-center gap-3 border-t pt-3">
                <Link to={`${supplier.id}/items`}>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 cursor-pointer gap-2"
                  >
                    <Package className="h-4 w-4" />
                    View Items
                  </Button>
                </Link>
                <Button
                  size="sm"
                  className="flex-1 cursor-pointer gap-2"
                  onClick={() => {
                    setCurrentSupplier(supplier)
                    setOpenUpdate(true)
                  }}
                >
                  <Pencil className="h-4 w-4" />
                  Edit Supplier
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      ) : (
        <div className="col-span-full py-12 text-center text-muted-foreground">
          No suppliers found....
        </div>
      )}
    </>
  )
}

export default SuppliersCardList
