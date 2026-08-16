import { useLoaderData } from "react-router-dom"
import type { PurchaseOrder } from "@/types/purchasing.type.ts"
import { PurchaseOrderCardList } from "@/components/purchasing/purchase_orders/PurchaseOrderCardList.tsx"

const Index = () => {
  const data = useLoaderData<PurchaseOrder[]>()

  return (
    <div className="p-5">
      <PurchaseOrderCardList purchaseOrders={data} />
    </div>
  )
}

export default Index
