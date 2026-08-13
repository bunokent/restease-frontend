import { fetchAllPO } from "@/services/purchasing.service.ts"
import { useLoaderData } from "react-router-dom"
import type { PurchaseOrder } from "@/types/purchasing.type.ts"
import { PurchaseOrderCardList } from "@/components/purchasing/purchase_orders/PurchaseOrderCardList.tsx"

// eslint-disable-next-line react-refresh/only-export-components
export const poIndexLoader = async () => {
  try {
    const response = await fetchAllPO()

    console.log(response)
    return response.data
  } catch (error) {
    console.error(error)
  }
}

const Index = () => {
  const data = useLoaderData<PurchaseOrder[]>()

  return (
    <div className="p-5">
      <PurchaseOrderCardList purchaseOrders={data} />
    </div>
  )
}

export default Index
