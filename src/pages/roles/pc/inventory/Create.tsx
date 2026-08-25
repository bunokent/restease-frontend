import { fetchItemsName } from "@/services/inventory.service"
import type { Item } from "@/types/purchasing.type"
import { useLoaderData } from "react-router-dom"

export const inventoryItemsNameLoader = async () => {
  try {
    const response = await fetchItemsName()

    return response.data
  } catch (error) {
    console.error(error)
  }
}
const Create = () => {
  const data = useLoaderData<Item[]>()

  console.log(data)
  return <div>Damn</div>
}

export default Create
