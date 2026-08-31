import { fetchItems } from "@/services/inventory.service.ts"
import { InventoryTable } from "@/components/inventory/InventoryTable.tsx"
import { Button } from "@/components/ui/button.tsx"
import type { ItemDetailPagination } from "@/types/inventory.type.ts"
import { type LoaderFunctionArgs, useLoaderData } from "react-router-dom"
import { useEffect, useState } from "react"
import type { ItemDetail } from "@/types/purchasing.type"
import { UpdateItemInventoryDialog } from "@/components/inventory/UpdateItemInventoryDialog"
import { CreateItemInventory } from "@/components/inventory/CreateItemInventory.tsx"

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
  const [openUpdate, setOpenUpdate] = useState<boolean>(false)
  const [openCreate, setOpenCreate] = useState<boolean>(false)

  useEffect(() => {
    if (data) setItems(data)
  }, [data])

  return (
    <div className="p-5">
      <div className="flex justify-end">
        <Button className="cursor-pointer" onClick={() => setOpenCreate(true)}>
          Create Item
        </Button>
      </div>
      <div>
        <InventoryTable
          items={items}
          setItems={setItems}
          setCurrentItem={setCurrentItem}
          setOpenUpdate={setOpenUpdate}
        />
      </div>

      {currentItem && (
        <UpdateItemInventoryDialog
          currentItem={currentItem}
          setOpen={setOpenUpdate}
          setCurrentItem={setCurrentItem}
          open={openUpdate}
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
