import { PurchaseOrderDetails } from "@/components/purchasing/purchase_orders/PurchaseOrderDetails"
import { Button } from "@/components/ui/button"
import { useGoBack } from "@/hooks/useGoBack"
import { fetchPO } from "@/services/purchasing.service"
import type { PurchaseOrder } from "@/types/purchasing.type"
import { ArrowLeftIcon } from "lucide-react"
import { useLoaderData, type LoaderFunctionArgs } from "react-router-dom"

export const PODetailLoader = async ({
  params,
  request,
}: LoaderFunctionArgs) => {
  try {
    const id = params.id ?? ""
    const page = new URL(request.url).searchParams.get("page") ?? "1"

    const response = await fetchPO(id, page)

    return response.data
  } catch (error) {
    console.error(error)
  }
}

const Details = () => {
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
      <PurchaseOrderDetails purchaseOrder={data} />
    </div>
  )
}

export default Details
