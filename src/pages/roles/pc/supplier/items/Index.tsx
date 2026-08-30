import { Button } from "@/components/ui/button.tsx"
import { Link, type LoaderFunctionArgs, useLoaderData } from "react-router-dom"
import { ArrowLeft, ArrowLeftIcon, Edit3, Plus } from "lucide-react"
import { fetchSupplierItem } from "@/services/purchasing.service.ts"
import type { Item, ItemDetail, SupplierItem } from "@/types/purchasing.type.ts"
import { SupplierItemCardList } from "@/components/purchasing/suppliers/items/SupplierItemCardList.tsx"

export interface SupplierItems extends ItemDetail {
  item: Item
  supplier_item: SupplierItem
}
// eslint-disable-next-line react-refresh/only-export-components
export const supplierItemsLoader = async ({ params }: LoaderFunctionArgs) => {
  const id = params.id ?? ""
  try {
    const response = await fetchSupplierItem(id)

    return response.data
  } catch (error) {
    console.error(error)
  }
}

const Index = () => {
  const data = useLoaderData()

  return (
    <div className="p-5">
      <div className="mb-3 flex justify-between">
        <Link to="../.." relative="path">
          <Button
            size="icon"
            className="w- mb-5 flex w-fit cursor-pointer gap-2 p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
          >
            <ArrowLeftIcon className="h-5 w-5" />
            Return
          </Button>
        </Link>
        <div className="flex gap-4">
          <Link to="create">
            <Button className="cursor-pointer">
              <Plus className="h-4 w-4" />
              Add Items
            </Button>
          </Link>
          <Link to="update">
            <Button className="cursor-pointer bg-orange-800">
              <Edit3 className="h-4 w-4" />
              Update Items
            </Button>
          </Link>
        </div>
      </div>
      <div>
        <SupplierItemCardList apiItems={data} />
      </div>
    </div>
  )
}

export default Index
