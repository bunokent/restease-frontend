import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

import * as React from "react"
import type { SupplierRequest, Supplier } from "@/types/purchasing.type.ts"
import SupplierForm from "@/components/purchasing/suppliers/SupplierForm.tsx"
interface Props {
  setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  supplier: Supplier | null
}

const SupplierUpdateDialog = ({
  setSuppliers,
  open,
  setOpen,
  supplier,
}: Props) => {
  const initData: SupplierRequest = {
    name: supplier?.name ?? "",
    email: supplier?.email ?? "",
    contact_person: supplier?.contact_person ?? "",
    contact_number: supplier?.contact_number ?? "",
    address: supplier?.address ?? "",
    status: supplier?.status ?? "",
    since: supplier?.since ?? new Date().getFullYear(),
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col overflow-hidden p-0 sm:p-0">
        {/* Header - Fixed */}
        <div className="shrink-0 border-b px-4 pt-6 pb-2 sm:px-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-xl font-semibold tracking-tight sm:text-2xl">
              Update Supplier
            </DialogTitle>
            <DialogDescription className="mt-1 sm:mt-1.5">
              Fill in the details below to update supplier to your system.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-2 sm:px-6">
          <SupplierForm
            id={supplier?.id ?? null}
            setSuppliers={setSuppliers}
            initData={initData}
            setOpen={setOpen}
            type="update"
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default SupplierUpdateDialog
