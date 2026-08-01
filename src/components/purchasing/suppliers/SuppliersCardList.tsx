import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Mail,
  User,
  Phone,
  Calendar,
  Pencil,
  Package,
  Inbox,
  Plus,
  Info,
  Building2,
  Trash,
  Trash2,
  Loader2,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { Supplier } from "@/types/purchasing.type.ts"
import * as React from "react"
import { Link } from "react-router-dom"
import { useState } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { destroySupplier } from "@/services/purchasing.service.ts"

interface Props {
  suppliers: Supplier[]
  setOpenCreate: React.Dispatch<React.SetStateAction<boolean>>
  setOpenUpdate: React.Dispatch<React.SetStateAction<boolean>>
  setOpenView: React.Dispatch<React.SetStateAction<boolean>>
  setCurrentSupplier: React.Dispatch<React.SetStateAction<Supplier | null>>
  setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>
}

const SuppliersCardList = ({
  suppliers,
  setOpenCreate,
  setOpenUpdate,
  setOpenView,
  setCurrentSupplier,
  setSuppliers,
}: Props) => {
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const [openDelete, setOpenDelete] = useState<boolean>(false)
  const [currentDeleteSupplier, setCurrentDeleteSupplier] =
    useState<Supplier | null>(null)
  const [loading, setLoading] = useState<boolean>(false)

  async function handleDelete() {
    setLoading(true)
    try {
      const response = await destroySupplier(currentDeleteSupplier?.id ?? "")

      toast.success(response?.message)
      setSuppliers((prev) => [
        ...prev.filter((supplier) => supplier.id !== currentDeleteSupplier?.id),
      ])
      setCurrentDeleteSupplier(null)
      setOpenDelete(false)
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.response) {
        if (axiosError.response.status >= 400) {
          toast.error(
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error
            axiosError.response.data.message
          )
        }
      }
    } finally {
      setLoading(false)
    }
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
    <>
      {/* Total Suppliers Counter */}
      <div className="mb-4 flex items-center justify-between rounded-lg border bg-card px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium text-muted-foreground">
            Total Suppliers
          </span>
        </div>
        <span className="text-lg font-bold">{suppliers.length}</span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
        {suppliers &&
          suppliers.map((supplier) => (
            <Card
              key={supplier.id}
              className="flex flex-col border bg-card text-card-foreground transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg"
            >
              <CardHeader className="pb-2">
                <div className="flex items-start gap-4">
                  <Avatar className="h-14 w-14 shrink-0">
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {getInitials(supplier.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-lg font-semibold break-words">
                      {supplier.name}
                    </CardTitle>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          supplier.status === "active"
                            ? "default"
                            : "destructive"
                        }
                        className="text-xs whitespace-nowrap"
                      >
                        {supplier.status.charAt(0).toUpperCase() +
                          supplier.status.slice(1)}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="text-xs whitespace-nowrap"
                      >
                        Since {supplier.since}
                      </Badge>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 cursor-pointer"
                      onClick={() => {
                        setOpenView(true)
                        setCurrentSupplier(supplier)
                      }}
                    >
                      <Info className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col pt-2">
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {/* Contact Person */}
                  <div className="flex items-start gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                    <User className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                        Contact
                      </p>
                      <p className="text-sm font-medium break-words">
                        {supplier.contact_person}
                      </p>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex items-start gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                        Email
                      </p>
                      <a
                        href={`mailto:${supplier.email}`}
                        className="text-sm font-medium wrap-break-word transition-colors hover:text-primary"
                      >
                        {supplier.email}
                      </a>
                    </div>
                  </div>

                  {/* Contact Number */}
                  <div className="flex items-start gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                        Phone
                      </p>
                      <a
                        href={`tel:${supplier.contact_number}`}
                        className="text-sm font-medium wrap-break-word transition-colors hover:text-primary"
                      >
                        {supplier.contact_number}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                        Since
                      </p>
                      <p className="text-sm font-medium wrap-break-word">
                        {supplier.since}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-4 flex flex-col gap-2 border-t pt-3 sm:flex-row">
                  <Link to={`${supplier.id}/items`} className="flex-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full cursor-pointer gap-2 whitespace-nowrap"
                    >
                      <Package className="h-4 w-4 shrink-0" />
                      View Items
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    className="w-full flex-2 cursor-pointer gap-2 whitespace-nowrap"
                    onClick={() => {
                      setCurrentSupplier(supplier)
                      setOpenUpdate(true)
                    }}
                  >
                    <Pencil className="h-4 w-4 shrink-0" />
                    Edit Supplier
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    className="w-full flex-1 cursor-pointer gap-2 whitespace-nowrap"
                    onClick={() => {
                      setCurrentDeleteSupplier(supplier)
                      setOpenDelete(true)
                    }}
                  >
                    <Trash className="h-4 w-4 shrink-0" />
                  </Button>{" "}
                </div>
              </CardContent>
            </Card>
          ))}
      </div>

      <Dialog open={openDelete} onOpenChange={setOpenDelete}>
        <DialogContent className="max-w-md gap-0 overflow-hidden p-0 sm:max-w-lg">
          {/* Header */}
          <div className="border-b px-6 pt-6 pb-4">
            <DialogHeader>
              <div className="flex items-start gap-4">
                <div className="min-w-0 flex-1">
                  <DialogTitle className="text-xl font-bold tracking-tight">
                    Delete Supplier
                  </DialogTitle>
                  <DialogDescription className="mt-1 text-sm text-muted-foreground">
                    Are you sure you want to delete "
                    {currentDeleteSupplier?.name}"? This action cannot be
                    undone.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
          </div>

          {/* Content */}
          <div className="px-6 py-5">
            <div className="rounded-lg border bg-card p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-muted/50 p-2">
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-muted-foreground">
                    You are about to delete:
                  </p>
                  <p className="truncate font-semibold">
                    {currentDeleteSupplier?.name}
                  </p>
                </div>
              </div>

              {/* Supplier Stats */}
              <div className="mt-3 flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                <div className="flex items-center gap-2">
                  <Package className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    Total Items
                  </span>
                </div>
                <span className="text-sm font-semibold">
                  {currentDeleteSupplier?.total_items || 0}
                </span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t px-6 py-4">
            <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={() => setOpenDelete(false)}
                className="w-full cursor-pointer sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                className="w-full cursor-pointer gap-2 sm:w-auto"
                onClick={handleDelete}
                disabled={loading}
              >
                <Trash2 className="h-4 w-4" />
                {loading ? <Loader2 className="animate-spin" /> : "Delete"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default SuppliersCardList
