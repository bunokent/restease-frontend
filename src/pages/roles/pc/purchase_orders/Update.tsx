import { PurchaseOrderUpdateForm } from "@/components/purchasing/purchase_orders/PurchaseOrderUpdateForm.tsx"
import { Link, type LoaderFunctionArgs, useLoaderData } from "react-router-dom"
import type { PurchaseOrder } from "@/types/purchasing.type.ts"
import { fetchPO } from "@/services/purchasing.service"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon } from "lucide-react"

// eslint-disable-next-line react-refresh/only-export-components
export const updatePurchaseOrderLoader = async ({
  params,
}: LoaderFunctionArgs) => {
  try {
    const id = params.id ?? ""

    const response = await fetchPO(id)

    return response.data
  } catch (error) {
    console.error(error)
  }
}

const Update = () => {
  const data = useLoaderData<PurchaseOrder>()
  return (
    <div className="p-5">
      <Link to="../.." relative="path" className="w-full cursor-pointer">
        <Button variant="ghost" size="icon" className="h-9 w-9 cursor-pointer">
          <ArrowLeftIcon className="h-5 w-5" />
        </Button>
      </Link>
      <PurchaseOrderUpdateForm purchaseOrder={data} />
    </div>
  )
}

export default Update
