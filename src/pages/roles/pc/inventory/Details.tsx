import { ItemDetailsInventory } from "@/components/inventory/ItemDetailsInventory"
import { Button } from "@/components/ui/button"
import { fetchItem } from "@/services/inventory.service"
import type { ItemDetail } from "@/types/purchasing.type"
import { ArrowLeftIcon } from "lucide-react"
import { useState } from "react"
import { Link, useLoaderData, type LoaderFunctionArgs } from "react-router-dom"

export const inventoryItemLoader = async ({ params }: LoaderFunctionArgs) => {
  try {
    const id = params.id ?? ""
    const response = await fetchItem(id)

    return response.data
  } catch (error) {
    console.error(error)
  }
}

const Details = () => {
  const data = useLoaderData<ItemDetail>()
  const [openUpdate, setOpenUpdate] = useState<boolean>(false)
  const [item, setItem] = useState<ItemDetail | null>(data)

  return (
    <div className="p-5">
      <div>
        <Link to=".." relative="path" className="w-full cursor-pointer">
          <Button size="icon" className="h-9 w-9 cursor-pointer">
            <ArrowLeftIcon className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <ItemDetailsInventory
            openUpdate={openUpdate}
            setOpenUpdate={setOpenUpdate}
            item={item}
            setItem={setItem}
          />
        </div>
      </div>
    </div>
  )
}

export default Details
