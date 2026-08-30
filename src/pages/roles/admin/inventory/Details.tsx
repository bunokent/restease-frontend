import { ItemDetailsInventory } from "@/components/inventory/ItemDetailsInventory"
import { Button } from "@/components/ui/button"
import { useGoBack } from "@/hooks/useGoBack"
import type { ItemDetail } from "@/types/purchasing.type"
import { ArrowLeftIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { useLoaderData } from "react-router-dom"

const Details = () => {
  const data = useLoaderData<ItemDetail>()
  const [openUpdate, setOpenUpdate] = useState<boolean>(false)
  const [item, setItem] = useState<ItemDetail | null>(data)
  const back = useGoBack()

  useEffect(() => {
    if (data) setItem(data)
  }, [data])

  return (
    <div className="p-5">
      <div>
        <Button
          size="icon"
          className="w- mb-2 flex w-fit cursor-pointer gap-2 p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
          onClick={back}
        >
          <ArrowLeftIcon className="h-5 w-5" />
          Return
        </Button>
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
