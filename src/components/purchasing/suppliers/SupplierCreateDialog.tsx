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
}

const CreateSupplierDialog = ({ setSuppliers, open, setOpen }: Props) => {
  const initData: SupplierRequest = {
    name: "",
    email: "",
    contact_person: "",
    contact_number: "",
    address: "",
    since: new Date().getFullYear(),
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col overflow-hidden p-0 sm:p-0">
        {/* Header - Fixed */}
        <div className="shrink-0 border-b px-4 pt-6 pb-2 sm:px-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-xl font-semibold tracking-tight sm:text-2xl">
              Add New Supplier
            </DialogTitle>
            <DialogDescription className="mt-1 sm:mt-1.5">
              Fill in the details below to add a new supplier to your system.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-2 sm:px-6">
          <SupplierForm
            id={null}
            setSuppliers={setSuppliers}
            initData={initData}
            setOpen={setOpen}
            type="create"
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default CreateSupplierDialog
