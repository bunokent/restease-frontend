import { CreateDeliveryFromPO } from "@/components/purchasing/purchase_orders/CreateDeliveryFromPO"
import { Button } from "@/components/ui/button"
import { useGoBack } from "@/hooks/useGoBack"
import { fetchCreateDeliveryIndex } from "@/services/purchasing.service"
import type { PurchaseOrder } from "@/types/purchasing.type"
import { ArrowLeftIcon } from "lucide-react"
import { useLoaderData, type LoaderFunctionArgs } from "react-router-dom"

export const createDeliveryLoader = async ({ params }: LoaderFunctionArgs) => {
  try {
    const response = await fetchCreateDeliveryIndex(params.id ?? "")

    return response.data as PurchaseOrder
  } catch (error) {}
}

const CreateDelivery = () => {
  const data = useLoaderData<PurchaseOrder>()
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
      <CreateDeliveryFromPO purchaseOrder={data} />
    </div>
  )
}

export default CreateDelivery
