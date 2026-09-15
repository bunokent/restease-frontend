import { InventoryTable } from "@/components/inventory/InventoryTable.tsx"
import { Button } from "@/components/ui/button.tsx"
import type { ItemDetailPagination } from "@/types/inventory.type.ts"
import { useLoaderData } from "react-router-dom"
import { useEffect, useState } from "react"
import type { ItemDetail } from "@/types/purchasing.type"
import { CreateItemInventory } from "@/components/inventory/CreateItemInventory.tsx"
import { AdjustItemInventoryDialog } from "@/components/inventory/AdjustItemInventoryDialog"

const Index = () => {
  const data = useLoaderData<ItemDetailPagination>()
  const [items, setItems] = useState<ItemDetailPagination>(data)
  const [currentItem, setCurrentItem] = useState<ItemDetail | null>(null)
  const [openAdjust, setOpenAdjust] = useState<boolean>(false)
  const [openCreate, setOpenCreate] = useState<boolean>(false)

  useEffect(() => {
    setItems(data)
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
          setOpenAdjust={setOpenAdjust}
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

      <div>
        <CreateItemInventory open={openCreate} setOpen={setOpenCreate} />
      </div>
    </div>
  )
}

export default Index
