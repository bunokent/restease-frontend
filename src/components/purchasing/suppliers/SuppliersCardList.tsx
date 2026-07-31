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
  Inbox,
  Plus,
} from "lucide-react"
import type { Supplier } from "@/types/purchasing.type.ts"
import * as React from "react"
import { Link } from "react-router-dom"

interface Props {
  suppliers: Supplier[]
  setOpenCreate: React.Dispatch<React.SetStateAction<boolean>>
  setOpenUpdate: React.Dispatch<React.SetStateAction<boolean>>
  setCurrentSupplier: React.Dispatch<React.SetStateAction<Supplier | null>>
}

const SuppliersCardList = ({
  suppliers,
  setOpenCreate,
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

  if (suppliers.length <= 0)
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
        <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
          <Inbox
            className="h-12 w-12 text-blue-500 dark:text-blue-400"
            strokeWidth={1.5}
          />
        </div>
        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
          No Suppliers found
        </h3>

        <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
          Get started by adding first supplier.
        </p>

        <Button
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none dark:focus:ring-offset-gray-900"
          onClick={() => setOpenCreate(true)}
        >
          <Plus className="h-4 w-4" />
          Add New Supplier
        </Button>
      </div>
    )

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {suppliers &&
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
        ))}
    </div>
  )
}

export default SuppliersCardList
