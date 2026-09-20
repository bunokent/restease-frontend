import RestockItemForm from "@/components/inventory/items/RestockItemForm"
import { restockIndex } from "@/services/purchasing.service"
import type { Item } from "@/types/purchasing.type"
import { useLoaderData } from "react-router-dom"

export const restockLoader = async () => {
  try {
    const response = await restockIndex()

    return response.data as Item[]
  } catch (error) {
    console.error(error)
  }
}
const Restock = () => {
  const data = useLoaderData<Item[]>()
  console.log(data)
  return (
    <div className="p-5">
      <RestockItemForm items={data} />
    </div>
  )
}

export default Restock
