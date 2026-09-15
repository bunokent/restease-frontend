import { fetchItems } from "@/services/inventory.service.ts"
import { InventoryTable } from "@/components/inventory/items/InventoryTable.tsx"
import { Button } from "@/components/ui/button.tsx"
import type { ItemDetailPagination } from "@/types/inventory.type.ts"
import { type LoaderFunctionArgs, useLoaderData } from "react-router-dom"
import { useEffect, useState } from "react"
import type { ItemDetail } from "@/types/purchasing.type"
import { CreateItemInventory } from "@/components/inventory/items/CreateItemInventory.tsx"
import { AdjustItemInventoryDialog } from "@/components/inventory/items/AdjustItemInventoryDialog"
import UpdateItemInventory from "@/components/inventory/items/UpdateItemInventory"
import { Plus } from "lucide-react"

// eslint-disable-next-line react-refresh/only-export-components
export const inventoryItemsLoader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const url = new URL(request.url)
    const page = url.searchParams.get("page") ?? 0
    const nameDir = url.searchParams.get("sort-name") ?? "asc"
    const descriptionDir = url.searchParams.get("sort-description") ?? "asc"
    const params = `?page=${page}&sort-name=${nameDir}&sort-description=${descriptionDir}`
    const response = await fetchItems(params)

    return response.data
  } catch (error) {
    console.error(error)
  }
}

const Index = () => {
  const data = useLoaderData<ItemDetailPagination>()
  const [items, setItems] = useState<ItemDetailPagination>(data)
  const [currentItem, setCurrentItem] = useState<ItemDetail | null>(null)
  const [openAdjust, setOpenAdjust] = useState<boolean>(false)
  const [openCreate, setOpenCreate] = useState<boolean>(false)
  const [openUpdate, setOpenUpdate] = useState<boolean>(false)

  useEffect(() => {
    if (data) setItems(data)
  }, [data])

  return (
    <div className="p-5">
      <div className="flex justify-end">
        <Button className="cursor-pointer" onClick={() => setOpenCreate(true)}>
          <Plus />
          Create Item
        </Button>
      </div>
      <div>
        <InventoryTable
          items={items}
          setItems={setItems}
          setCurrentItem={setCurrentItem}
          setOpenAdjust={setOpenAdjust}
          setOpenUpdate={setOpenUpdate}
        />
      </div>

      {currentItem && (
        <AdjustItemInventoryDialog
          currentItem={currentItem}
          setOpen={setOpenAdjust}
          setCurrentItem={setCurrentItem}
          open={openAdjust}
          page="index"
        />
      )}

      {currentItem && (
        <UpdateItemInventory
          item={currentItem}
          open={openUpdate}
          setOpen={setOpenUpdate}
          setItem={setCurrentItem}
          page="index"
        />
      )}

      <div>
        <CreateItemInventory open={openCreate} setOpen={setOpenCreate} />
      </div>
    </div>
  )
}

export default Index
