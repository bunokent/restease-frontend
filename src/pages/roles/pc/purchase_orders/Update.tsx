import { PurchaseOrderUpdateForm } from "@/components/purchasing/purchase_orders/PurchaseOrderUpdateForm.tsx"
import { type LoaderFunctionArgs, useLoaderData } from "react-router-dom"
import type { PurchaseOrder } from "@/types/purchasing.type.ts"
import { fetchPO, fetchUpdatePO } from "@/services/purchasing.service"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon } from "lucide-react"
import { useGoBack } from "@/hooks/useGoBack"

// eslint-disable-next-line react-refresh/only-export-components
export const updatePurchaseOrderLoader = async ({
  params,
}: LoaderFunctionArgs) => {
  try {
    const id = params.id ?? ""

    const response = await fetchUpdatePO(id)

    return response.data
  } catch (error) {
    console.error(error)
  }
}

const Update = () => {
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
      <PurchaseOrderUpdateForm purchaseOrder={data} />
    </div>
  )
}

export default Update
