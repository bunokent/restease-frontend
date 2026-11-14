import { DeliveryDetails } from "@/components/purchasing/deliveries/DeliveryDetails"
import { Button } from "@/components/ui/button"
import { useGoBack } from "@/hooks/useGoBack"
import { fetchDelivery } from "@/services/purchasing.service"
import type { Delivery } from "@/types/purchasing.type"
import { ArrowLeftIcon } from "lucide-react"
import { useLoaderData, type LoaderFunctionArgs } from "react-router-dom"

// eslint-disable-next-line react-refresh/only-export-components
export const deliveryDetailsLoader = async ({ params }: LoaderFunctionArgs) => {
  try {
    const id = params.id ?? ""
    const response = await fetchDelivery(id)

    return response.data as Delivery
  } catch (error) {
    console.error(error)
  }
}
const Details = () => {
  const data = useLoaderData<Delivery>()
  const back = useGoBack()

  console.log(data)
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
      <DeliveryDetails delivery={data} />
    </div>
  )
}

export default Details
