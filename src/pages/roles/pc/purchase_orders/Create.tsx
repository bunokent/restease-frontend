import CreatePurchaseOrderForm from "@/components/purchasing/purchase_orders/CreatePOForm"
import { Button } from "@/components/ui/button"
import { useGoBack } from "@/hooks/useGoBack"
import { fetchCreatePOIndex } from "@/services/purchasing.service"
import type { Item } from "@/types/purchasing.type"
import { ArrowLeftIcon } from "lucide-react"
import { useLoaderData } from "react-router-dom"

// eslint-disable-next-line react-refresh/only-export-components
export const createPOLoader = async () => {
  try {
    const response = await fetchCreatePOIndex()

    return response.data as Item[]
  } catch {
    // loaders swallow errors -> the page null-guards
  }
}
const Create = () => {
  const data = useLoaderData<Item[]>()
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
      <div>
        <CreatePurchaseOrderForm items={data} />
      </div>
    </div>
  )
}

export default Create
