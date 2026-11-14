import { ConvertToPoForm } from "@/components/purchasing/purchase_requests/ConvertToPOForm"
import { Button } from "@/components/ui/button"
import { useGoBack } from "@/hooks/useGoBack"
import { fetchConvertToPOIndex } from "@/services/purchasing.service"
import type { Request, Supplier } from "@/types/purchasing.type"
import { ArrowLeftIcon } from "lucide-react"
import { useLoaderData, type LoaderFunctionArgs } from "react-router-dom"

type ResponseAPI = {
  request: Request
  suppliers: Supplier[]
}

// eslint-disable-next-line react-refresh/only-export-components
export const convertToPOLoader = async ({ url }: LoaderFunctionArgs) => {
  try {
    const newURL = new URL(url)

    const id = newURL.searchParams.get("id")

    const response = await fetchConvertToPOIndex(id ?? "")

    return response.data as ResponseAPI
  } catch (error) {
    console.error(error)
  }
}

const ConvertToPO = () => {
  const data = useLoaderData<ResponseAPI>()
  const back = useGoBack()

  console.log(data)

  return (
    <div className="p-5">
      <div>
        <Button
          size="icon"
          className="w- mb-2 flex w-fit cursor-pointer gap-2 p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
          onClick={back}
        >
          <ArrowLeftIcon className="h-5 w-5" />
          Return
        </Button>
      </div>
      <ConvertToPoForm request={data.request} suppliers={data.suppliers} />
    </div>
  )
}

export default ConvertToPO
