import { fetchItems } from "@/services/inventory.service.ts"
import { InventoryTable } from "@/components/purchasing/inventory/InventoryTable.tsx"
import { Button } from "@/components/ui/button.tsx"
import type { ItemDetailPagination } from "@/types/inventory.type.ts"
import { useLoaderData } from "react-router-dom"

// eslint-disable-next-line react-refresh/only-export-components
export const itemsInventoryLoader = async () => {
  try {
    const response = await fetchItems("")

    return response.data
  } catch (error) {
    console.error(error)
  }
}
const Index = () => {
  const data = useLoaderData<ItemDetailPagination>()

  return (
    <div className="p-5">
      <div className="flex justify-end">
        <Button className="cursor-pointer">Create Item</Button>
      </div>
      <div>
        <InventoryTable apiItems={data} />
      </div>
    </div>
  )
}

export default Index
