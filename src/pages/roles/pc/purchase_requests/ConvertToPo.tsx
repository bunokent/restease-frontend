import { Link, type LoaderFunctionArgs, useLoaderData } from "react-router-dom"
import { fetchConvertPrToPo } from "@/services/purchasing.service.ts"
import { ConvertToPOForm } from "@/components/purchasing/purchase_requests/ConvertToPoForm.tsx"
import { Button } from "@/components/ui/button.tsx"
import { ArrowLeftIcon } from "lucide-react"
import type { Request, Supplier } from "@/types/purchasing.type.ts"
import { useGoBack } from "@/hooks/useGoBack"

// eslint-disable-next-line react-refresh/only-export-components
export const convertToPoLoader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const url = new URL(request.url)
    const idsParam = url.searchParams.get("ids")

    if (!idsParam) return null

    const response = await fetchConvertPrToPo(idsParam)
    return {
      requests: response.data.requests,
      suppliers: response.data.suppliers,
    }
  } catch (error) {
    console.error(error)
  }
}

const ConvertToPo = () => {
  const { requests, suppliers } = useLoaderData<{
    requests: Request[]
    suppliers: Supplier[]
  }>()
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
        <ConvertToPOForm requests={requests} suppliers={suppliers} />
      </div>
    </div>
  )
}

export default ConvertToPo
