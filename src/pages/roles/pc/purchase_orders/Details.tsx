import { PurchaseOrderDetails } from "@/components/purchasing/purchase_orders/PurchaseOrderDetails"
import { Button } from "@/components/ui/button"
import type { PurchaseOrder } from "@/types/purchasing.type"
import { ArrowLeftIcon } from "lucide-react"
import { Link, useLoaderData } from "react-router-dom"

const Details = () => {
  const data = useLoaderData<PurchaseOrder>()
  return (
    <div className="p-5">
      <Link to="../" relative="path" className="w-full cursor-pointer">
        <Button variant="ghost" size="icon" className="h-9 w-9 cursor-pointer">
          <ArrowLeftIcon className="h-5 w-5" />
        </Button>
      </Link>
      <PurchaseOrderDetails purchaseOrder={data} />
    </div>
  )
}

export default Details
