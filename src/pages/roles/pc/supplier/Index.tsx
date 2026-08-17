import { fetchSuppliers } from "@/services/purchasing.service.ts"
import { useLoaderData } from "react-router-dom"
import type { Supplier } from "@/types/purchasing.type.ts"
import SuppliersCardList from "@/components/purchasing/suppliers/SuppliersCardList.tsx"
import { Button } from "@/components/ui/button.tsx"
import { useState } from "react"
import SupplierCreateDialog from "@/components/purchasing/suppliers/SupplierCreateDialog.tsx"
import SupplierUpdateDialog from "@/components/purchasing/suppliers/SupplierUpdateDialog.tsx"
import SupplierDetailsDialog from "@/components/purchasing/suppliers/SupplierDetailsDialog.tsx"

// eslint-disable-next-line react-refresh/only-export-components
export const suppliersLoader = async () => {
  try {
    const response = await fetchSuppliers()

    return response.data
  } catch (error) {
    console.error(error)
  }
}
const Index = () => {
  const loaderData = useLoaderData<Supplier[]>()
  const [suppliers, setSuppliers] = useState<Supplier[]>(loaderData)
  const [openCreate, setOpenCreate] = useState<boolean>(false)
  const [openUpdate, setOpenUpdate] = useState<boolean>(false)
  const [openView, setOpenView] = useState<boolean>(false)
  const [currentSupplier, setCurrentSupplier] = useState<Supplier | null>(null)

  return (
    <div className="p-5">
      <div className="mb-3 flex justify-end">
        <Button className="cursor-pointer" onClick={() => setOpenCreate(true)}>
          Add Supplier
        </Button>
      </div>

      <div>
        <SuppliersCardList
          suppliers={suppliers}
          setOpenUpdate={setOpenUpdate}
          setOpenView={setOpenView}
          setOpenCreate={setOpenCreate}
          setCurrentSupplier={setCurrentSupplier}
          setSuppliers={setSuppliers}
        />
      </div>

      <SupplierCreateDialog
        open={openCreate}
        setOpen={setOpenCreate}
        setSuppliers={setSuppliers}
      />

      <SupplierUpdateDialog
        open={openUpdate}
        setOpen={setOpenUpdate}
        setSuppliers={setSuppliers}
        supplier={currentSupplier}
      />

      <SupplierDetailsDialog
        open={openView}
        setOpen={setOpenView}
        supplier={currentSupplier}
      />
    </div>
  )
}

export default Index
