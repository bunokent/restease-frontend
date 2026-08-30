import { type LoaderFunctionArgs, useLoaderData } from "react-router-dom"
import { fetchPurchaseRequest } from "@/services/purchasing.service.ts"
import { PRDetailView } from "@/components/purchasing/purchase_requests/PRDetailView.tsx"
import type { Request } from "@/types/purchasing.type.ts"
import type { Employee } from "@/types/hris.type.ts"
import type { RequestItem } from "@/types/purchasing.type.ts"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon } from "lucide-react"
import { useGoBack } from "@/hooks/useGoBack"

// eslint-disable-next-line react-refresh/only-export-components
export const purchaseRequestLoader = async ({ params }: LoaderFunctionArgs) => {
  const id = params.id ?? ""
  try {
    const response = await fetchPurchaseRequest(id)

    return response.data
  } catch (error) {
    console.log(error)
  }
}

export interface PurchaseRequestDetail extends Request {
  employee: Employee
  request_items: RequestItem[]
}
const Details = () => {
  const data = useLoaderData<PurchaseRequestDetail>()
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
        <PRDetailView request={data} />
      </div>
    </div>
  )
}

export default Details
