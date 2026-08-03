import { fetchPurchaseRequests } from "@/services/purchasing.service.ts"
import type { Request } from "@/types/purchasing.type.ts"
import { useLoaderData } from "react-router-dom"
import { PRCardList } from "@/components/purchasing/purchase_requests/PRCardList.tsx"

// eslint-disable-next-line react-refresh/only-export-components
export const purchaseRequestsLoader = async () => {
  try {
    const response = await fetchPurchaseRequests()

    return response.data
  } catch (error) {
    console.error(error)
  }
}

export interface PurchaseRequests extends Request {
  request_items_count: number
}

const Index = () => {
  const data = useLoaderData<PurchaseRequests[]>()

  console.log(data)
  return (
    <div>
      <div className="p-5">
        <PRCardList requests={data} />
      </div>
    </div>
  )
}

export default Index
