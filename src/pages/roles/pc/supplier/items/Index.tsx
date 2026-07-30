import { Button } from "@/components/ui/button.tsx"
import { Link, type LoaderFunctionArgs, useLoaderData } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { fetchSupplierItem } from "@/services/purchasing.service.ts"
import type { Item, ItemDetail, SupplierItem } from "@/types/purchasing.type.ts"
import { SupplierItemCardList } from "@/components/purchasing/suppliers/items/SupplierItemCardList.tsx"

export interface SupplierItems extends ItemDetail {
  item: Item
  pivot: SupplierItem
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
  const data = useLoaderData<SupplierItems[]>()

  return (
    <div className="p-5">
      <div className="mb-3 flex justify-between">
        <Link to="../.." relative="path">
          <Button className="cursor-pointer">
            <ArrowLeft />
          </Button>
        </Link>
        <Link to="create">
          <Button className="cursor-pointer">Add Items</Button>
        </Link>
      </div>
        <div>
          <SupplierItemCardList apiItems={data} />
        </div>
    </div>
  )
}

export default Index
