import { PaymentBatchDetails } from "@/components/purchasing/purchase_payments/PaymentBatchDetails"
import { Button } from "@/components/ui/button"
import { useGoBack } from "@/hooks/useGoBack"
import { fetchPaymentBatch } from "@/services/purchasing.service"
import type { PaymentBatch } from "@/types/purchasing.type"
import { ArrowLeftIcon } from "lucide-react"
import { useLoaderData, type LoaderFunctionArgs } from "react-router-dom"

// eslint-disable-next-line react-refresh/only-export-components
export const paymentBatchDetailsLoader = async ({
  params,
}: LoaderFunctionArgs) => {
  try {
    const id = params.id ?? ""

    const response = await fetchPaymentBatch(id)

    return response.data as PaymentBatch
  } catch (error) {
    console.error(error)
    return null
  }
}

const Details = () => {
  const data = useLoaderData<PaymentBatch | null>()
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

      {data ? (
        <PaymentBatchDetails paymentBatch={data} />
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-muted-foreground">Payment batch not found.</p>
        </div>
      )}
    </div>
  )
}

export default Details
