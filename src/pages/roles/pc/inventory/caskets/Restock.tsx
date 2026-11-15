import RestockItemForm from "@/components/inventory/items/RestockItemForm"
import { Button } from "@/components/ui/button"
import { useGoBack } from "@/hooks/useGoBack"
import { casketRestockIndex } from "@/services/purchasing.service"
import type { Item } from "@/types/purchasing.type"
import { ArrowLeftIcon } from "lucide-react"
import { useLoaderData } from "react-router-dom"

// eslint-disable-next-line react-refresh/only-export-components
export const casketRestockLoader = async () => {
  try {
    const response = await casketRestockIndex()

    return response.data as Item[]
  } catch (error) {
    console.error(error)
  }
}
const RestockCasket = () => {
  const data = useLoaderData<Item[]>() ?? []
  const back = useGoBack()

  return (
    <div className="p-5">
      <Button
        size="icon"
        className="w- mb-2 flex w-fit cursor-pointer gap-2 p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
        onClick={back}
      >
        <ArrowLeftIcon className="h-5 w-5" />
        Return
      </Button>
      <RestockItemForm
        items={data}
        title="Purchased Caskets to Restock"
        info="Only caskets linked to items (purchased caskets) can be restocked — manufactured caskets have no supplier. Any below their reorder point are pre-selected and the cheapest supplier for each is auto-selected."
        emptyMessage="No purchased caskets to reorder."
      />
    </div>
  )
}

export default RestockCasket
