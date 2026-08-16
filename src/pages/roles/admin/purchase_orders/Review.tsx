import { Link, useLoaderData } from "react-router-dom"
import type { PurchaseOrder } from "@/types/purchasing.type.ts"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon } from "lucide-react"
import { PurchaseOrderReviewForm } from "@/components/purchasing/purchase_orders/PurchaseOrderReviewForm.tsx"

const Review = () => {
  const data = useLoaderData<PurchaseOrder>()
  return (
    <div className="p-5">
      <Link to="../.." relative="path" className="w-full cursor-pointer">
        <Button variant="ghost" size="icon" className="h-9 w-9 cursor-pointer">
          <ArrowLeftIcon className="h-5 w-5" />
        </Button>
      </Link>
      <PurchaseOrderReviewForm purchaseOrder={data} />
    </div>
  )
}

export default Review
