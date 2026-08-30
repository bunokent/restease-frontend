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
        <Button
          size="icon"
          className="flex w-fit cursor-pointer gap-2 p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
        >
          <ArrowLeftIcon className="h-5 w-5" />
          Return
        </Button>
      </Link>
      <PurchaseOrderReviewForm purchaseOrder={data} />
    </div>
  )
}

export default Review
