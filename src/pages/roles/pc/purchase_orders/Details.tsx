import { PurchaseOrderDetails } from "@/components/purchasing/purchase_orders/PurchaseOrderDetails"
import type { PurchaseOrder } from "@/types/purchasing.type"
import { useLoaderData } from "react-router-dom"

const Details = () => {
  const data = useLoaderData<PurchaseOrder>()
  return (
    <div>
      <PurchaseOrderDetails purchaseOrder={data} />
    </div>
  )
}

export default Details
