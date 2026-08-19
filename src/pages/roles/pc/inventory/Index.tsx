import { useLoaderData } from "react-router-dom"
import type { Item } from "@/types/purchasing.type.ts"
import { fetchItems } from "@/services/inventory.service.ts"
import { InventoryCardList } from "@/components/purchasing/inventory/InventoryCard.tsx"

// eslint-disable-next-line react-refresh/only-export-components
export const inventoryLoader = async () => {
  try {
    const response = await fetchItems()

    return response.data
  } catch (error) {
    console.error(error)
  }
}
const Index = () => {
  const data = useLoaderData<Item[]>()

  console.log(data)

  return (
    <div>
      <InventoryCardList items={data} />
    </div>
  )
}

export default Index
